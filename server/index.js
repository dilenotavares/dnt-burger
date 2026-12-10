import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import db from './db.js';
import {
    getOrderWaitStatus,
    getQueueSummary,
    VALID_STATUS_CODES
} from './services/queueService.js';
import { ifoodConfig } from './integrations/ifood/ifoodConfig.js';
import { ifoodClient } from './integrations/ifood/ifoodClient.js';
import { mapIfoodEventToStatus, mapIfoodOrderToInternal } from './integrations/ifood/ifoodMapper.js';

const app = express();
const PORT = process.env.PORT || 3001;
const SECRET_KEY = process.env.JWT_SECRET || 'your_super_secret_key_change_this_in_production';

app.use(cors());
app.use(bodyParser.json({
    verify: (req, _res, buf) => {
        req.rawBody = buf;
    }
}));

function authenticateToken(req, res, next) {
    const token = req.headers['x-access-token'];
    if (!token) {
        return res.status(401).json({ auth: false, message: 'Token não fornecido. Faça login para continuar.' });
    }
    jwt.verify(token, SECRET_KEY, (err, decoded) => {
        if (err) {
            return res.status(401).json({ auth: false, message: 'Sessão expirada ou inválida. Faça login novamente.' });
        }
        req.userId = decoded.id;
        next();
    });
}

// Register Endpoint
app.post('/api/register', (req, res) => {
    const { name, email, password } = req.body || {};
    if (!name || !email || !password) {
        return res.status(400).json({ auth: false, message: 'Preencha nome, e-mail e senha.' });
    }
    if (String(password).length < 6) {
        return res.status(400).json({ auth: false, message: 'A senha deve ter pelo menos 6 caracteres.' });
    }

    const hashedPassword = bcrypt.hashSync(password, 8);

    db.run(`INSERT INTO users (name, email, password) VALUES (?, ?, ?)`,
        [name.trim(), email.trim().toLowerCase(), hashedPassword],
        function (err) {
            if (err) {
                if (err.message.includes('UNIQUE constraint failed')) {
                    return res.status(400).json({ auth: false, message: 'Este e-mail já está cadastrado.' });
                }
                return res.status(500).json({ auth: false, message: 'Erro ao cadastrar usuário.' });
            }
            const token = jwt.sign({ id: this.lastID }, SECRET_KEY, { expiresIn: 86400 });
            res.status(200).json({ auth: true, token: token, user: { id: this.lastID, name: name.trim(), email: email.trim().toLowerCase() } });
        }
    );
});

// Login Endpoint
app.post('/api/login', (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) {
        return res.status(400).json({ auth: false, message: 'Informe e-mail e senha.' });
    }

    db.get(`SELECT * FROM users WHERE email = ?`, [email.trim().toLowerCase()], (err, user) => {
        if (err) return res.status(500).json({ auth: false, message: 'Erro interno no servidor.' });
        if (!user) return res.status(404).json({ auth: false, message: 'Usuário não encontrado.' });

        const passwordIsValid = bcrypt.compareSync(password, user.password);
        if (!passwordIsValid) return res.status(401).json({ auth: false, token: null, message: 'Senha incorreta.' });

        const token = jwt.sign({ id: user.id }, SECRET_KEY, { expiresIn: 86400 });
        res.status(200).json({ auth: true, token: token, user: { id: user.id, name: user.name, email: user.email } });
    });
});

// Redefinição de senha (fluxo demonstração)
app.post('/api/forgot-password', (req, res) => {
    const { email, newPassword } = req.body || {};
    if (!email || !newPassword) {
        return res.status(400).json({ success: false, message: 'Informe o e-mail e a nova senha.' });
    }
    if (String(newPassword).length < 6) {
        return res.status(400).json({ success: false, message: 'A nova senha deve ter pelo menos 6 caracteres.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    db.get(`SELECT id FROM users WHERE email = ?`, [normalizedEmail], (err, user) => {
        if (err) return res.status(500).json({ success: false, message: 'Erro interno no servidor.' });
        if (!user) return res.status(404).json({ success: false, message: 'E-mail não cadastrado.' });

        const hashedPassword = bcrypt.hashSync(newPassword, 8);
        db.run(`UPDATE users SET password = ? WHERE id = ?`, [hashedPassword, user.id], (updateErr) => {
            if (updateErr) return res.status(500).json({ success: false, message: 'Erro ao atualizar a senha.' });
            res.status(200).json({ success: true, message: 'Senha atualizada com sucesso! Faça login com a nova senha.' });
        });
    });
});

// Criar pedido
app.post('/api/orders', authenticateToken, async (req, res) => {
    const { products, total, payment_method, address, complement, phone } = req.body || {};
    if (!Array.isArray(products) || products.length === 0 || typeof total !== 'number' || !address) {
        return res.status(400).json({ message: 'Dados do pedido inválidos ou incompletos.' });
    }
    const productsJson = JSON.stringify(products);

    let estimatedWait = 20;
    try {
        const summary = await getQueueSummary();
        estimatedWait = summary.estimatedWaitMinutes;
    } catch {
        // mantém padrão caso falhe
    }

    db.run(
        `INSERT INTO orders (user_id, products, total, payment_method, address, complement, phone, source, status_code, estimated_wait_minutes) VALUES (?, ?, ?, ?, ?, ?, ?, 'WEB', 'PLACED', ?)`,
        [req.userId, productsJson, total, payment_method || 'pix', address, complement || '', phone || '', estimatedWait],
        function (err) {
            if (err) return res.status(500).json({ message: 'Erro ao criar o pedido.' });
            res.status(200).json({ id: this.lastID, status_code: 'PLACED', estimated_wait_minutes: estimatedWait, message: 'Pedido criado com sucesso.' });
        }
    );
});

// Resumo público da fila de espera (antes/durante o checkout)
app.get('/api/queue/summary', async (_req, res) => {
    try {
        const summary = await getQueueSummary();
        res.status(200).json(summary);
    } catch {
        res.status(500).json({ message: 'Erro ao consultar fila de espera.' });
    }
});

// Rota de espera do pedido (acompanhamento em tempo real)
app.get('/api/orders/:id/wait-status', authenticateToken, (req, res) => {
    const orderId = req.params.id;
    db.get(`SELECT * FROM orders WHERE id = ? AND user_id = ?`, [orderId, req.userId], async (err, order) => {
        if (err) return res.status(500).json({ message: 'Erro ao consultar status do pedido.' });
        if (!order) return res.status(404).json({ message: 'Pedido não encontrado.' });

        try {
            const waitStatus = await getOrderWaitStatus(order);
            res.status(200).json(waitStatus);
        } catch {
            res.status(500).json({ message: 'Erro ao calcular posição na fila.' });
        }
    });
});

// Atualizar status do pedido (painel/cozinha/demo) + sincronização futura com iFood
app.patch('/api/orders/:id/status', authenticateToken, (req, res) => {
    const orderId = req.params.id;
    const { status_code: nextStatus } = req.body || {};

    if (!nextStatus || !VALID_STATUS_CODES.has(nextStatus)) {
        return res.status(400).json({ message: 'Status de pedido inválido.' });
    }

    db.get(`SELECT * FROM orders WHERE id = ? AND user_id = ?`, [orderId, req.userId], (err, order) => {
        if (err) return res.status(500).json({ message: 'Erro ao buscar pedido.' });
        if (!order) return res.status(404).json({ message: 'Pedido não encontrado.' });

        db.run(
            `UPDATE orders SET status_code = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
            [nextStatus, nextStatus, order.id],
            async (updateErr) => {
                if (updateErr) return res.status(500).json({ message: 'Erro ao atualizar status do pedido.' });

                let ifoodSync = null;
                if (order.source === 'IFOOD' && order.external_id) {
                    try {
                        ifoodSync = await ifoodClient.syncStatusToIfood(order.external_id, nextStatus);
                    } catch (syncErr) {
                        ifoodSync = { error: syncErr.message };
                    }
                }

                db.get(`SELECT * FROM orders WHERE id = ?`, [order.id], async (_err2, updatedOrder) => {
                    const waitStatus = await getOrderWaitStatus(updatedOrder || { ...order, status_code: nextStatus });
                    res.status(200).json({ ...waitStatus, ifoodSync });
                });
            }
        );
    });
});

function verifyIfoodSignature(req) {
    const signature = req.headers['x-ifood-signature'];
    if (!signature || !req.rawBody) return false;

    const expected = crypto
        .createHmac('sha256', ifoodConfig.webhookSecret)
        .update(req.rawBody)
        .digest('hex');

    const sigBuf = Buffer.from(String(signature), 'utf8');
    const expBuf = Buffer.from(expected, 'utf8');
    if (sigBuf.length !== expBuf.length) return false;
    return crypto.timingSafeEqual(sigBuf, expBuf);
}

// Webhook oficial preparado para integração futura com o iFood
app.post('/api/webhooks/ifood', (req, res) => {
    if (!verifyIfoodSignature(req)) {
        return res.status(401).json({ message: 'Assinatura x-ifood-signature inválida.' });
    }

    const event = req.body || {};
    const eventId = event.id || event.eventId;
    const orderExternalId = event.orderId || event.order?.id;
    const eventCode = event.code || event.fullCode || 'PLACED';

    if (!eventId || !orderExternalId) {
        return res.status(400).json({ message: 'Payload de evento iFood inválido.' });
    }

    db.run(
        `INSERT INTO integration_events (provider, event_id, order_external_id, event_code, payload, processed) VALUES ('IFOOD', ?, ?, ?, ?, 0)`,
        [String(eventId), String(orderExternalId), String(eventCode), JSON.stringify(event)],
        function (insertErr) {
            if (insertErr) {
                if (insertErr.message.includes('UNIQUE constraint failed')) {
                    return res.status(202).json({ accepted: true, duplicate: true, message: 'Evento já processado.' });
                }
                return res.status(500).json({ message: 'Erro ao registrar evento iFood.' });
            }

            const mappedStatus = mapIfoodEventToStatus(eventCode);

            db.get(`SELECT * FROM orders WHERE external_id = ?`, [String(orderExternalId)], (findErr, existingOrder) => {
                if (findErr) return res.status(500).json({ message: 'Erro ao consultar pedido externo.' });

                if (!existingOrder && mappedStatus === 'PLACED') {
                    const mapped = mapIfoodOrderToInternal(event.order || { id: orderExternalId, displayId: event.displayId });
                    db.run(
                        `INSERT INTO orders (user_id, products, total, payment_method, address, complement, phone, source, external_id, external_display_id, status_code, status) VALUES (NULL, ?, ?, ?, ?, ?, ?, 'IFOOD', ?, ?, 'PLACED', 'PLACED')`,
                        [
                            JSON.stringify(mapped.products),
                            mapped.total,
                            mapped.payment_method,
                            mapped.address,
                            mapped.complement,
                            mapped.phone,
                            mapped.external_id,
                            mapped.external_display_id
                        ],
                        (createErr) => {
                            if (createErr) return res.status(500).json({ message: 'Erro ao salvar pedido iFood.' });
                            db.run(`UPDATE integration_events SET processed = 1 WHERE event_id = ?`, [String(eventId)]);
                            return res.status(202).json({ accepted: true, action: 'order_created', status_code: 'PLACED' });
                        }
                    );
                    return;
                }

                if (existingOrder && mappedStatus) {
                    db.run(
                        `UPDATE orders SET status_code = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
                        [mappedStatus, mappedStatus, existingOrder.id],
                        (updErr) => {
                            if (updErr) return res.status(500).json({ message: 'Erro ao atualizar pedido iFood.' });
                            db.run(`UPDATE integration_events SET processed = 1 WHERE event_id = ?`, [String(eventId)]);
                            return res.status(202).json({ accepted: true, action: 'status_updated', status_code: mappedStatus });
                        }
                    );
                    return;
                }

                db.run(`UPDATE integration_events SET processed = 1 WHERE event_id = ?`, [String(eventId)]);
                return res.status(202).json({ accepted: true, action: 'ignored' });
            });
        }
    );
});

// Sincronização manual/agendada de polling com iFood (quando IFOOD_ENABLED=true)
app.post('/api/integrations/ifood/sync', authenticateToken, async (_req, res) => {
    try {
        const events = await ifoodClient.pollEvents();
        res.status(200).json({ enabled: ifoodConfig.enabled, events });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Consultar pedido (somente do usuário autenticado)
app.get('/api/orders/:id', authenticateToken, (req, res) => {
    const orderId = req.params.id;
    db.get(`SELECT * FROM orders WHERE id = ? AND user_id = ?`, [orderId, req.userId], (err, order) => {
        if (err) return res.status(500).json({ message: 'Erro ao buscar o pedido.' });
        if (!order) return res.status(404).json({ message: 'Pedido não encontrado.' });
        res.status(200).json(order);
    });
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
