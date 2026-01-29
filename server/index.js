import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import db from './db.js';

const app = express();
const PORT = 3001;
const SECRET_KEY = 'your_super_secret_key_change_this_in_production';

app.use(cors());
app.use(bodyParser.json());

// Register Endpoint/Ponto de extremidade de registro
app.post('/api/register', (req, res) => {
    const { name, email, password } = req.body;
    const hashedPassword = bcrypt.hashSync(password, 8);

    db.run(`INSERT INTO users (name, email, password) VALUES (?, ?, ?)`,
        [name, email, hashedPassword],
        function (err) {
            if (err) {
                if (err.message.includes('UNIQUE constraint failed')) {
                    return res.status(400).send({ message: 'Email already exists.' });
                }
                return res.status(500).send({ message: 'Error registering user.' });
            }
            // Login automático após o cadastro
            const token = jwt.sign({ id: this.lastID }, SECRET_KEY, { expiresIn: 86400 });
            res.status(200).send({ auth: true, token: token, user: { id: this.lastID, name: name, email: email } });
        }
    );
});

// Login Endpoint/Ponto de extremidade de login
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;

    db.get(`SELECT * FROM users WHERE email = ?`, [email], (err, user) => {
        if (err) return res.status(500).send('Error on the server.');
        if (!user) return res.status(404).send('No user found.');

        const passwordIsValid = bcrypt.compareSync(password, user.password);
        if (!passwordIsValid) return res.status(401).send({ auth: false, token: null });

        const token = jwt.sign({ id: user.id }, SECRET_KEY, { expiresIn: 86400 });
        res.status(200).send({ auth: true, token: token, user: { id: user.id, name: user.name, email: user.email } });
    });
});

// Criar pedido
app.post('/api/orders', (req, res) => {
    const token = req.headers['x-access-token'];
    if (!token) return res.status(401).send({ auth: false, message: 'No token provided.' });

    jwt.verify(token, SECRET_KEY, (err, decoded) => {
        if (err) return res.status(500).send({ auth: false, message: 'Failed to authenticate token.' });

        const { products, total, payment_method, address } = req.body;
        const productsJson = JSON.stringify(products);

        db.run(`INSERT INTO orders (user_id, products, total, payment_method, address) VALUES (?, ?, ?, ?, ?)`,
            [decoded.id, productsJson, total, payment_method, address],
            function (err) {
                if (err) return res.status(500).send("There was a problem creating the order.");
                res.status(200).send({ id: this.lastID, message: "Order created successfully" });
            }
        );
    });
});

// Fazer o pedido
app.get('/api/orders/:id', (req, res) => {
    const orderId = req.params.id;
    // Para simplificar, não estamos verificando a propriedade do token aqui, mas em produção você deveria.
    db.get(`SELECT * FROM orders WHERE id = ?`, [orderId], (err, order) => {
        if (err) return res.status(500).send("There was a problem finding the order.");
        if (!order) return res.status(404).send("No order found.");
        res.status(200).send(order);
    });
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
