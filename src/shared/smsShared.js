const baseUrl = "https://api.taqnyat.sa/";
const token = "a1570e94bb4766ecda8a6e64126f6e0c";
const axios = require('axios');

const sendSMS = async (to, message) => {
  try {
    const response = await axios.post(`${baseUrl}v1/messages`, {
      recipients: [to],
      body: message,
      sender: "WIMI" // لازم يكون مفعّل في حسابك
    }, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    console.log("SMS sent successfully:", response.data);
  } catch (error) {
    if (error.response) {
      console.error("Error sending SMS:", error.response.data);
    } else {
      console.error("Error sending SMS:", error.message);
    }
  }
};

module.exports = {
  sendSMS
};
