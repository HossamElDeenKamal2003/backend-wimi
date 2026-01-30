const response = require("../shared/sharedResponse");
const { sendSMS } = require("../shared/smsShared");  // ← استخدم نظام تَقنيات

const sendSms = async (req, res) => {
  try {
    const { phoneNumber, link } = req.body;

    const message = `اهلا بك عميل ويمي، برجاء اتمام عملية الشراء والدفع على الرابط التالي: ${link}`;

    // استخدام Taqnyat API
    await sendSMS(phoneNumber, message);

    return response.success(res, "SMS sent successfully");
  } catch (error) {
    console.error(error);
    return response.serverError(res, error.message);
  }
};

module.exports = { sendSms };
