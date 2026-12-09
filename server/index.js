import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import db from './db.js';

const app = express();
const PORT = process.env.PORT || 3001;
const SECRET_KEY = process.env.JWT_SECRET || 'your_super_secret_key_change_this_in_production';

app.use(cors());
app.use(bodyParser.json());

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
app.post('/api/orders', authenticateToken, (req, res) => {
    const { products, total, payment_method, address, complement, phone } = req.body || {};
    if (!Array.isArray(products) || products.length === 0 || typeof total !== 'number' || !address) {
        return res.status(400).json({ message: 'Dados do pedido inválidos ou incompletos.' });
    }
    const productsJson = JSON.stringify(products);

    db.run(
        `INSERT INTO orders (user_id, products, total, payment_method, address, complement, phone) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [req.userId, productsJson, total, payment_method || 'pix', address, complement || '', phone || ''],
        function (err) {
            if (err) return res.status(500).json({ message: 'Erro ao criar o pedido.' });
            res.status(200).json({ id: this.lastID, message: 'Pedido criado com sucesso.' });
        }
    );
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
