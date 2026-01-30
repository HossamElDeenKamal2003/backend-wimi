const fatoraController = require('../controllers/paymentOrder');
const express = require('express');
const router = express.Router();
router.post('/create-payment', (req, res) => fatoraController.createPayment(req, res));
router.post('/tamara', (req, res)=>fatoraController.createTamara(req, res));
router.post('/emkan', (req, res)=>fatoraController.createEmkanOrder(req, res));
router.post('/tap', (req, res)=>fatoraController.createTapPayment(req, res));
module.exports = router;