// server.js
const express = require('express');
const path = require('path');
const cors = require('cors');
const bodyParser = require('body-parser');
const connectDB = require('./src/confiq/dbConfiq');
const dotenv = require('dotenv');

const routes = require('./src/interfaces/routes/index');
const morgan = require('morgan');
dotenv.config({ path: './src/.env' });
require('./src/domain/whatsapp/whatsapp');
const app = express();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/mydb';
const listEndpoints = require('express-list-endpoints');
app.use(cors({
  origin: '*',
  methods: ['GET','POST','PATCH','DELETE'],
  allowedHeaders: '*', // يسمح بأي هيدر
}));

app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(morgan('dev'));
app.get('/', (req, res) => {
    res.send('Server is running!');
});

app.get('/emkan/success', async(req, res)=>{
  res.status(200).send("Sucess Payment");
})

app.get('/emkan/failure', async(req, res)=>{
  res.status(200).send("Failed Payment");
})


app.use('/', routes);

const axios = require("axios");
const Orders = require("./src/domain/models/orders");
const DirectPayment = require("./src/domain/models/directPaymentModel");
const { directPayment } = require('./src/application/traderService');

app.get('/test', async(req, res)=>{
  const orders = await DirectPayment.find();
  let total = 0;
  for(let i=0; i<orders.length; i++){
    for(let j=0; j<orders[i].orders.length; j++){
      total += orders[i].orders[j].price*(orders[i].orders[j].quantity || 1);
    }
  }
  res.status(200).send(`Total price of all direct payment orders: ${total}`);
})

// ✅ تماراً sandbox token
const tamaraToken = "eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiJ9.eyJhY2NvdW50SWQiOiIwODllMWZhOC02NWUxLTRjMzgtOWE4OC0zMTNjYzgwNjdhNDUiLCJ0eXBlIjoibWVyY2hhbnQiLCJzYWx0IjoiYzFmMGRlYjI4ZjY2MWRlYmJjZjhiMDdiNzgzZjE1NzQiLCJyb2xlcyI6WyJST0xFX01FUkNIQU5UIl0sImlhdCI6MTc1NzUzNTg4MiwiaXNzIjoiVGFtYXJhIn0.nFFoRg1Nu73uGE2UK2P9n3SvIkxqyx6Tf7t91zHJHahbTZrgG0e0rY_RiUlud55V8M2MBHf4b670IzAH5H6zTYpfO-LXThujZCy59WM77lthZRC7NDljxN3313PepjZRNYXmN5T51NRsutCP8Pp9RZbjsL34OV71XQvik9Mb890LXowAmQJtGvzg-_dV-ICm8QKSGFqDyZqMaRDp3BxOku7xBC7_7g1eFvS7UcBYmJtlurS69g6Kwg830oT27Uy1ZoW9aPJZwtJxlJTY43H9OHdp3BddBme5VO1Ixkg7eX7nguo27S0a8jIsFL2h46PXkf0VxSDZ_KpxaU51L3Uksw"; // حط التوكن في env بدل ما تكتبه صريح

// ✅ عند نجاح الدفع
app.get("/payment/success", async (req, res) => {
  try {
    const { orderId, paymentStatus } = req.query;
    console.log("✅ Payment Successful:", { orderId, paymentStatus });

    let redirectOrderId = null;

    // ابحث في Orders
    let order = await Orders.findOne({ tamaraId: orderId });
    if (order) {
      order.paymentState = "Completed";
      await order.save();
      redirectOrderId = order._id;
      console.log("💾 Updated normal order paymentState to Completed");
    } else {
      // ابحث في DirectPayment
      const directPaymentOrder = await DirectPayment.findOne({ tamaraId: orderId });
      if (directPaymentOrder) {
        directPaymentOrder.orders.forEach((item) => (item.status = "completed"));
        await directPaymentOrder.save();
        redirectOrderId = directPaymentOrder._id;
        console.log("💾 Updated DirectPayment order status to completed");
      } else {
        console.log("⚠️ Order not found in both models");
      }
    }

    if (!redirectOrderId) {
      return res.send("⚠️ Payment successful, but order not found.");
    }

    // صفحة تعرض رسالة ثم Redirect تلقائي
    res.send(`
      <html>
        <head>
          <meta charset="UTF-8" />
          <title>Payment Success</title>
          <meta http-equiv="refresh" content="2;url=https://wimi.sa/checkout-payment/${redirectOrderId}" />
          <style>
            body { 
              font-family: Arial; 
              background: #f6fff8; 
              text-align: center; 
              padding-top: 80px;
            }
            .box {
              display: inline-block;
              padding: 20px 30px;
              border-radius: 10px;
              background: #e6ffed;
              border: 1px solid #b6f2c9;
              color: #059669;
              font-size: 18px;
            }
          </style>
        </head>
        <body>
          <div class="box">
            ✅ تم الدفع بنجاح<br/>
            سيتم إعادتك للطلب خلال ثانيتين...
          </div>
        </body>
      </html>
    `);

  } catch (error) {
    console.error("🔥 Error in /payment/success:", error.response?.data || error.message);
    res.status(500).send("❌ Error while handling payment success.");
  }
});

const tamara = "eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiJ9.eyJhY2NvdW50SWQiOiJkYzE2ZTVhNC1jNTc1LTQwYjUtYWQ1YS03NmI1NTk5NTM1YmQiLCJ0eXBlIjoibWVyY2hhbnQiLCJzYWx0IjoiMjFiODk4MGMtNjEzMC00M2QxLTg2ZmUtYmIwNzUxZDdjZDFlIiwicm9sZXMiOlsiUk9MRV9NRVJDSEFOVCJdLCJpc010bHMiOmZhbHNlLCJpYXQiOjE3NjAwOTg4OTAsImlzcyI6IlRhbWFyYSBQUCJ9.wR30jMizLl_UMsgwSvzyTD92BfCv3gNPod2N0-beFbjwwq_GbvKQQ1FmtbchVL5drVviqWFp1mod5qUp-4MTfK2uJgOAhudEQSEhS6-F5mJ8wM0mfGT47E3oS-zrtL4Y1WJBaRIgytFNk0B8L1TQrrFHcg48we1bhbb6nLEfP0W_F7_aqJw9xDLRyyoDLAzKEskV4kfaCWbejMHe5QJjFvAgx_3prRdC-22_fpPNDi506XODoZ9DC4rSBBIhjOknV--8SZuXF4rjZOiqzpN2Rk6PrM4s62_PDNFbJdcjvVPggrWGTXRwk3VNxdmxMYW-eqcjQ4ngsOum9SUtNj3QpA"


app.post('/payment/tamara/webhook', async (req, res) => {
  try {
    const { order_id, order_reference_id } = req.body;
    console.log("🧾 Webhook received from Tamara:", req.body);

    // Step 1: Authorize order
    const tamaraResponse = await axios.post(
      `https://api.tamara.co/orders/${order_id}/authorise`,
      {},
      {
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${tamara}`,
        },
      }
    );
    console.log("✅ Tamara authorization response:", tamaraResponse.data.authorized_amount.amount);
    console.log("orderId : ", tamaraResponse.data.order_id)
    const authorizedAmount = Number(tamaraResponse.data.authorized_amount.amount);

    // Step 2: Try to find the order in your DB
    let order = await Orders.findOne({ _id: order_reference_id });
    if (order) {
      order.paymentState = "Completed";
      await order.save();
      const payload = {
        order_id: tamaraResponse.data.order_id,
        total_amount: {
          amount: authorizedAmount,
          currency: "SAR"
        }
      };

      console.log("Capture request payload:", JSON.stringify(payload, null, 2));

      const captureRes = await axios.post(
        'https://api.tamara.co/payments/capture',
        payload,
        {
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${tamara}`,
          },
        }
      );

console.log("💰 Payment capture response:", captureRes.data);

      console.log("💰 Payment capture response:", captureRes.data);
      console.log("💾 Updated main order to 'Completed'");
    } else {
      // Step 3: Try direct payment
      const directOrder = await DirectPayment.findOne({ _id: order_reference_id });
      if (directOrder) { 
        console.log(directOrder)
        directOrder.status = "Completed";
        await directOrder.save();
        const captureRes = await axios.post(
          'https://api.tamara.co/payments/capture',
          {
            order_id: tamaraResponse.data.order_id,
            total_amount: {
              amount: authorizedAmount,
              currency: "SAR"
            }
          },
          {
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${tamara}`,
            },
          }
        );

        console.log("💰 Payment capture response:", captureRes.data);
        console.log("💾 Updated direct order to 'Completed'");
      } else {
        console.warn("⚠️ No matching order found for reference:", order_reference_id);
      }
    }

    // Step 4: Always respond 200 to Tamara
    return res.status(200).json({
      success: true,
      message: `Order ${order_reference_id} processed successfully`
    });

  } catch (error) {
    console.log(error)
    console.error("❌ Tamara Webhook Error:", error.response?.data || error.message);
    // Always respond with 200 (Tamara expects acknowledgment)
    return res.status(200).json({
      success: false,
      message: error.response?.data || error.message
    });
  }
});

const traders = require('./src/domain/models/trader');
const trader = require('./src/domain/models/trader');

app.post('/payment/notification', async (req, res) => {
  try {
    const { order_id, order_reference_id } = req.body;
    console.log("🧾 Webhook received from Tamara:", req.body);

    // Step 1: Authorize order
    const tamaraResponse = await axios.post(
      `https://api.tamara.co/orders/${order_id}/authorise`,
      {},
      {
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${tamara}`,
        },
      }
    );

    if (!tamaraResponse.data || !tamaraResponse.data.authorized_amount) {
      throw new Error("Tamara authorization failed");
    }

    console.log("✅ Tamara authorization response:", tamaraResponse.data.authorized_amount.amount);

    const authorizedAmount = Number(tamaraResponse.data.authorized_amount.amount);

    // Step 2: Try to find the order in your DB
    let order = await Orders.findOne({ _id: order_reference_id });

    if (order) {
      // Update only if payment not completed yet
      if (order.paymentState !== "completed") {
        const traderId = order.products[0].traderId;
        const traderWallet = await trader.findOne({ _id: traderId });
        const total = order.products.reduce((sum, p) => sum + p.price, 0);
        traderWallet.wallet += total; // زيادة المحفظة مرة واحدة
        await traderWallet.save();

        order.paymentState = "completed";
        await order.save();

        // Capture payment
        const payload = {
          order_id: tamaraResponse.data.order_id,
          total_amount: {
            amount: authorizedAmount,
            currency: "SAR"
          }
        };

        const captureRes = await axios.post(
          'https://api.tamara.co/payments/capture',
          payload,
          {
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${tamara}`,
            },
          }
        );

        console.log("💰 Payment capture response:", captureRes.data);
        console.log("💾 Updated main order to 'Completed'");
      } else {
        console.log("⚠️ Order already completed, skipping wallet update and capture");
      }
    } 
   else {
  // Step 3: Handle DirectPayment similarly
  const directOrder = await DirectPayment.findOne({ _id: order_reference_id });

  if (directOrder && !directOrder.isCompleted) {
    // حساب المجموع مع ضرب الكمية
    const total = directOrder.orders.reduce((sum, p) => sum + p.price * (p.quantity || 1), 0);
    const traderId = directOrder.traderId;

    // تحديث المحفظة فقط إذا لم تُحدث مسبقاً
    if (!directOrder.isWalletUpdated) {
      const traderWallet = await trader.findOne({ _id: traderId });
      traderWallet.wallet += total;
      await traderWallet.save();

      directOrder.isWalletUpdated = true; // بعد حفظ المحفظة
    }

    // تحديث حالة الطلبات
    directOrder.orders = directOrder.orders.map(item => ({
      ...item,
      status: "completed"
    }));
    directOrder.isCompleted = true;
    await directOrder.save();

    // طلب Capture للدفعة من Tamara
    await axios.post(
      'https://api.tamara.co/payments/capture',
      {
        order_id: tamaraResponse.data.order_id,
        total_amount: {
          amount: authorizedAmount,
          currency: "SAR"
        }
      },
      {
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${tamara}`,
        },
      }
    );

    console.log("💾 Updated direct order to 'Completed'");
  } else {
    console.warn("⚠️ No matching order found or already completed:", order_reference_id);
  }
}


    // Step 4: Always respond 200 to Tamara
    return res.status(200).json({
      success: true,
      message: `Order ${order_reference_id} processed successfully`
    });

  } catch (error) {
    console.error("❌ Tamara Webhook Error:", error.response?.data || error.message);
    return res.status(200).json({
      success: false,
      message: error.response?.data || error.message
    });
  }
});



app.post('/emkan/callback', async(req, res)=>{
  const data = req.body;
  console.log("Emkan callback body:", data);

  let walletUpdated = false;

  try {
    const orderId = data.orderCode;

    // البحث في Orders
    const order = await Orders.findOne({ emkanId: orderId });

    if(data.eventCode === 'DOWN_PAYMENT_SUCCESS' || data.eventCode === 'SUCCESS') {

      if(order) {
        const traderId = order.products[0].traderId;
        const traderWallet = await trader.findById(traderId);
        const total = order.products.reduce((sum, p) => sum + p.price, 0);

        if (!walletUpdated) {
          traderWallet.wallet += total;
          await traderWallet.save();
          walletUpdated = true;
        }

        order.paymentState = "Completed";
        await order.save();

      } else {
        // البحث في DirectPayment
        const directOrder = await DirectPayment.findOne({ emkanId: orderId });
        console.log("directOrder : ", directOrder)
        console.log("id :", orderId)
        if(directOrder) {
          const total = directOrder.orders.reduce((sum, p) => sum + p.price, 0);
          directOrder.orders = directOrder.orders.map(item => ({ ...item, status: "completed" }));

          const traderId = directOrder.traderId;
          const traderWallet = await trader.findById(traderId);

          if (!walletUpdated) {
            traderWallet.wallet += total;
            await traderWallet.save();
            walletUpdated = true;
          }

          await directOrder.save();
        }
      }
    }

    return res.status(200).send("Callback processed");

  } catch(error) {
    console.log(error);
    return res.status(500).json({ message: error.message });
  }
});


app.get('/ch', async (req, res) => {
  try {
    const pass = "Aa@11223344";

    // ابحث عن التاجر بالرقم
    const user = await Trader.findOne({ phoneNumber: "966574378871" });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // توليد hash للباسورد الجديد
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(pass, saltRounds);

    // تحديث الباسورد في قاعدة البيانات
    user.password = hashedPassword;
    await user.save();

    res.json({
      success: true,
      message: "Password updated successfully"
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});


// ✅ عند إلغاء الدفع
app.get("/payment/cancel", async (req, res) => {
  try {
    const { orderId, paymentStatus } = req.query;

    console.log("❌ Payment Canceled:", { orderId, paymentStatus });

    // ابحث في Orders
    let order = await Orders.findOne({ tamaraId: orderId }).select("_id");

    // لو مش موجود ابحث في DirectPayment
    if (!order) {
      order = await DirectPayment.findOne({ tamaraId: orderId }).select("_id");
    }

    if (!order) {
      return res.status(404).send("Order not found");
    }

    // صفحة تعرض رسالة للمستخدم ثم تعمل إعادة توجيه تلقائي
    res.send(`
      <html>
        <head>
          <meta charset="UTF-8" />
          <title>Payment Canceled</title>
          <meta http-equiv="refresh" content="2;url=https://wimi.sa/checkout-payment/${order._id}" />
          <style>
            body { 
              font-family: Arial; 
              background: #fafafa; 
              text-align: center; 
              padding-top: 80px;
            }
            .box {
              display: inline-block;
              padding: 20px 30px;
              border-radius: 10px;
              background: #fff5f5;
              border: 1px solid #ffcccc;
              color: #cc0000;
              font-size: 18px;
            }
          </style>
        </head>
        <body>
          <div class="box">
            ❌ لقد قمت بإلغاء عملية الدفع<br/>
            سيتم إعادتك لصفحة الدفع خلال ثانيتين...
          </div>
        </body>
      </html>
    `);

  } catch (error) {
    console.error("Cancel Error:", error);
    res.status(500).send("Server error");
  }
});

const Trader = require('./src/domain/models/trader');
const bcrypt = require('bcryptjs');
const ExcelJS = require("exceljs");

const userModel = require('./src/domain/models/userModel');

app.get('/tr', async (req, res) => {
  try {
    const startDate = new Date("2026-01-03T00:00:00");
    const endDate   = new Date("2026-01-10T00:00:00");

    const traders = await DirectPayment.find({
      createdAt: { $gte: startDate, $lte: endDate }
    }).populate('traderId', 'firstName lastName nameOfbussinessActor wallet');

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Traders Report");

    worksheet.columns = [
      { header: "Trader Name", key: "traderName", width: 30 },
      { header: "Business Name", key: "businessName", width: 25 },
      { header: "Order ID", key: "orderId", width: 20 },
      { header: "Title", key: "title", width: 30 },
      { header: "Price", key: "price", width: 10 },
      { header: "Quantity", key: "quantity", width: 10 },
      { header: "Total", key: "total", width: 15 },
      { header: "Status", key: "status", width: 15 },
      { header: "Created At", key: "createdAt", width: 20 },
    ];

    const duesMap = {};

    traders.forEach(doc => {
      const trader = doc.traderId;
      const traderName = trader ? `${trader.firstName || ""} ${trader.lastName || ""}` : "unknown";
      const businessName = trader ? trader.nameOfbussinessActor || "unknown" : "unknown";

      doc.orders.forEach(order => {
        const normalized = (order.status || "").trim().toLowerCase();

        if (normalized === "completed") {
          const price = Number(order.price) || 0;
          const quantity = Number(order.quantity) || 1;
          const total = price * quantity;

          worksheet.addRow({
            traderName,
            businessName,
            orderId: order.order_id,
            title: order.title,
            price,
            quantity,
            total,
            status: order.status,
            createdAt: doc.createdAt.toISOString()
          });

          if (trader && trader._id) {
            if (!duesMap[trader._id]) duesMap[trader._id] = 0;
            duesMap[trader._id] += total;
          }
        }
      });
    });

    // 🔥 تحديث wallet بدل dues
  // 🔥 تحديث dues بدل wallet
const updatePromises = Object.entries(duesMap).map(([traderId, amount]) => {
  return Trader.findByIdAndUpdate(
    traderId,
    { $set: { dues: amount } }, // ← هنا التحديث الحقيقي
    { new: true }
  );
});


    await Promise.all(updatePromises);

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      "attachment; filename=traders_report.xlsx"
    );

    await workbook.xlsx.write(res);
    res.end();

  } catch (error) {
    console.error(error);
    res.status(500).send("Error generating Excel");
  }
});

app.get('/phone', async (req, res) => {
  try {
   const trader = await Trader.findOne({ phoneNumber: "966506229776" });
   console.log(trader)
   trader.wallet += 545;
   await trader.save();
   return "Done";

  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: error })
  }
});


app.get('/trade', async(req,  res)=>{
  const trader = await Trader.findOne({ phoneNumber: "966539480457" }).select("imageOfiban");
  return res.status(200).json({trader})
})

app.get('/change-trader-status', async (req, res) => {
  try {
    const trader = await Trader.findOne({ email: "snaah1401@gmail.com" });

    if (!trader) {
      return res.status(404).json({ message: 'Trader not found' });
    }

    trader.dues = 0;
    trader.wallet = 670;

    await trader.save();

    res.status(200).json({ trader });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


app.get('/del', async (req, res) => {
  try {
    const traders = await Trader.find();

    for (const trader of traders) {
      if (
        trader.nameOfbussinessActor !== "مؤسسة زبن الله النهدي" &&
        trader.nameOfbussinessActor !== "مؤسسة منى ندا بن صلف العنزي للصيانة" &&
        trader.nameOfbussinessActor !== "مؤسسة سناء الاندلس التجارية" &&
        trader.nameOfbussinessActor !== "التميز ستور"
      ) {
        trader.wallet = 0;
        await trader.save(); 
      }
    }

    res.status(200).json({ message: "Wallet reset for all non-excluded traders" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


app.post('/ed', async(req, res)=>{
  const { name, amount } = req.body;
  const trader = await Trader.findOne({ email: name });
  console.log("trader : ", trader)
  if(!trader){
    return res.status(404).json({ message: "Trader not found" });
  }
  trader.dues = amount;
  await trader.save();
  res.status(200).json({ message: "Trader dues reset to 0" });
})

app.get("/tr/update-wallets-today", async (req, res) => {
  try {
    // هات معاملة واحدة
    const payment = await DirectPayment.findOne({ _id: "693473f99f1812f25bc37495" });

    if (!payment) {
      return res.status(404).json({ message: "DirectPayment not found" });
    }

    // تحديث محفظة التاجر
    const traderUpdate = await Trader.findOneAndUpdate(
      { _id: payment.traderId },
      { $inc: { wallet: 1200 } },  // زود 1200
      { new: true }
    );

    res.status(200).json({
      message: "Merchant wallet updated",
      traderId: traderUpdate._id,
      newWallet: traderUpdate.wallet
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error updating merchant wallets" });
  }
});








app.get('/pass', async(req, res)=>{
  const trader = await Trader.findOne({ email: "basar214@icloud.com" });
  res.status(200).json({ trader});
  
}) 






app.get('/edit', async (req, res) => {
  try {
    const id = "dc779b50";

    // هات دوكومنت واحد فقط بناءً على آخر 8 حروف
    const trader = await Trader.findOne({
      $expr: {
        $regexMatch: {
          input: { $toString: "$_id" },
          regex: id + "$"
        }
      }
    });

    if (!trader) {
      return res.status(404).json({ message: "Trader not found" });
    }

    // تحديث قيمة الـ wallet
    trader.dues += 280;
    await trader.save();

    return res.status(200).json({ message: "Wallet updated successfully" });

  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: error.message });
  }
});



app.get('/phone', async (req, res) => {
  try {
    const traders = await Trader.find({}, { phoneNumber: 1, _id: 0 });

    // لو مفيش Traders
    if (!traders.length) return res.status(404).send("No traders found");

    // عمل ملف Excel
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Phone Numbers");

    sheet.columns = [
      { header: "Phone Number", key: "phone", width: 20 }
    ];

    traders.forEach(t => {
      sheet.addRow({ phone: t.phoneNumber });
    });

    // تجهيز الملف للتحميل
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      "attachment; filename=trader_phones.xlsx"
    );

    await workbook.xlsx.write(res);
    res.end();

  } catch (err) {
    console.error(err);
    res.status(500).send("Server Error");
  }
});

const sendSMS = require('./src/shared/smsShared');
app.post('/sendSMS', async (req, res) => {
  await sendSMS.sendSMS("966553464078", "اهلا بك معك فريق ويمي من فضلك التواصل مع خدمة العملاء علي الرقم 920008888 للرد علي استفساراتك");
  res.status(200).send("SMS sent successfully");
})




// ✅ عند فشل الدفع
app.get("/payment/failure", (req, res) => {
  const { orderId, paymentStatus } = req.query;
  console.log("⚠️ Payment Failed:", { orderId, paymentStatus });
  res.send("⚠️ Payment Failed or Cancelled.");
});

app.get('/or', async(req, res)=>{
  const orders = await DirectPayment.findOne({ tamaraId: "34943084-d0b7-43f8-950d-441f265ee1bd" });
  return res.json(orders);
})

app.get('/ph', async(req, res)=>{
  const orders = await DirectPayment.find();
  const phoneNumber = "966535969576";
  const filteredOrders = orders.filter(order => order.orders.phoneNumber === phoneNumber && order.orders.status !== "completed");
  return res.json(filteredOrders);

})
app.get("/p", async (req, res) => {
  try {
    const traders = await Trader.find();

    for (let trader of traders) {
      trader.wallet = 0;
      await trader.save();
    }

    res.json("done");
  } catch (err) {
    console.error(err);
    res.status(500).send("Server error");
  }
});
app.get("/p", async (req, res) => {
  try {
    const traders = await Trader.find();

    for (let trader of traders) {
      trader.wallet = 0;
      await trader.save();
    }

    res.json("done");
  } catch (err) {
    console.error(err);
    res.status(500).send("Server error");
  }
});

app.post("/api/waffy-payment", async (req, res) => {
  const { amount, customer } = req.body;

  try {
    const response = await fetch("https://sandbox-api.waffyapp.com/v1/payments", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer wf_sbx_1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6p" // Use your sandbox merchant key
      },
      body: JSON.stringify({
        amount,
        currency: "SAR",
        customer,
        description: `Order Test`,
        enableTabby: true
      })
    });

    const data = await response.json();
    res.json({ paymentUrl: data.paymentUrl });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.get('/ver', async (req, res) => {
  try {
    const user = await userModel.findOne({ phoneNumber: "966556646142" });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    user.verify = true;
    await user.save();

    res.status(200).json({ user });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});


app.post('/postUrl', async(req, res)=>{
  console.log("Received URL:", req.body);
  res.status(200).send("URL received");
});

app.get('/redirecturl', async (req, res) => {
  try {
    const tapId = req.query.tap_id;

    if (!tapId) {
      return res.status(400).send("Missing tap_id");
    }

    const response = await axios.get(
      `https://api.tap.company/v2/charges/${tapId}`,
      {
        headers: {
          Authorization: `Bearer ${process.env.TAP_SECRET_KEY}`
        }
      }
    );

    const charge = response.data;
    console.log("Charge Details:", charge);

    if (charge.status !== 'CAPTURED') {
      console.log("⚠ Payment status:", charge.status);
      return res.status(200).send("Payment not completed");
    }

    const order = await DirectPayment.findOne({ tapId });

    if (!order) {
      console.error("❌ Order not found for tapId:", tapId);
      return res.status(404).send("Order not found");
    }

    // 🛡️ حماية من التكرار
    if (order.paymentStatus === "paid") {
      console.log("⚠ Order already processed");
      return res.status(200).send("Already processed");
    }

    const traderId = order.traderId;
    const trader = await Trader.findById(traderId);

    if (!trader) {
      console.error("❌ Trader not found:", traderId);
      return res.status(404).send("Trader not found");
    }

    const total = order.orders.reduce(
      (sum, p) => sum + p.price * (p.quantity || 1),
      0
    );

    // تحديث المحفظة
    trader.wallet += total;
    await trader.save();

    // تحديث الطلب
    order.orders.forEach(item => {
      item.status = "completed";
    });

    order.paymentStatus = "paid";
    order.paidAt = new Date();

    await order.save();

    console.log("✅ Payment processed successfully");

    res.status(200).send("Payment confirmed");

  } catch (error) {
    console.error("❌ Error fetching charge details:", error.response?.data || error.message);
    res.status(500).send("Error fetching charge details");
  }
});
const bcryptjs = require('bcryptjs');


app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.get('/change', (req, res) => {
  res.render('index', { message: null });
});

app.post('/change', async (req, res) => {
  const { newPassword } = req.body;
  try {
    const trader = await Trader.findOne({ phoneNumber: "966538286632" });

    if (!trader) {
      return res.render('index', { message: "Trader not found" });
    }

    const salt = await bcryptjs.genSalt(10);
    trader.password = await bcryptjs.hash(newPassword, salt);
    await trader.save();

    res.render('index', { message: "Password updated successfully ✅" });

  } catch (error) {
    console.error(error);
    res.render('index', { message: "Server error ❌" });
  }
});


const PORT2 = 3000;

app.listen(PORT2, () => {
  console.log(`Server running on http://localhost:${PORT2}`);
});
const endpoints = listEndpoints(app);
console.log(JSON.stringify(endpoints, null, 2));
connectDB(MONGO_URI).catch((err) => {
    console.error('Failed to connect to MongoDB:', err);
});