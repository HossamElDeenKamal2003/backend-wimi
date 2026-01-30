// import { fatora, tamaraPay, emkan } from '../../application/payments/fatora.js';
const { fatora, emkan, tamaraPay, tap } = require('../../application/payments/fatora.js')
const fatoraController = fatora;
const tamaraController = tamaraPay;
const emkanController = emkan;
const tapController = tap;
module.exports = { fatoraController, tamaraController, emkanController, tapController };
