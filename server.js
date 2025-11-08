// server.js
import express from "express";
import bodyParser from "body-parser";
import { ethers } from "ethers";
import dotenv from "dotenv";
dotenv.config();

const app = express();
app.use(bodyParser.json());

// ---- Provider & Config ----
const provider = new ethers.JsonRpcProvider(process.env.ALCHEMY_URL);
const RECEIVER = (process.env.RECEIVER_ADDRESS || "").toLowerCase();
const USDC = process.env.USDC_CONTRACT;
const PRICE = ethers.parseUnits("1.0", 6); // 1 USDC for demo

const ERC20_ABI = [
  "event Transfer(address indexed from, address indexed to, uint256 value)",
  "function balanceOf(address) view returns (uint256)",
];

// ---- Verify ERC-20 transfer reached RECEIVER ----
async function verifyERC20Payment(txHash) {
  try {
    const receipt = await provider.waitForTransaction(txHash, 1);
    if (!receipt || receipt.status !== 1) return false;

    const iface = new ethers.Interface(ERC20_ABI);
    for (const log of receipt.logs) {
      try {
        const parsed = iface.parseLog(log);
        if (
          parsed.name === "Transfer" &&
          parsed.args.to.toLowerCase() === RECEIVER &&
          parsed.args.value >= PRICE
        ) {
          console.log("✅ USDC payment verified!");
          return true;
        }
      } catch (_) {
        // not a Transfer log — skip
      }
    }
    console.warn("❌ No matching USDC Transfer found");
    return false;
  } catch (err) {
    console.error("verifyERC20Payment error:", err);
    return false;
  }
}

// ---- Core Route ----
app.get("/api/data", async (req, res) => {
  const paymentHeader = req.headers["x-payment"];

  if (!paymentHeader) {
    return res.status(402).json({
      version: "x402-1.0",
      paymentRequirements: [
        {
          type: "erc20",
          network: "eth-sepolia",
          token: "USDC",
          amount: Number(ethers.formatUnits(PRICE, 6)),
          address: RECEIVER,
          contract: USDC,
          expiry: Date.now() + 5 * 60 * 1000,
        },
      ],
      message: "💰 Send 1 USDC to the receiver before accessing this resource",
    });
  }

  try {
    const payment = JSON.parse(paymentHeader);
    const ok = await verifyERC20Payment(payment.txHash);
    if (!ok) return res.status(400).json({ error: "Payment not verified" });

    return res.json({
      data: "🎉 Verified USDC payment — here’s your secret content!",
      txHash: payment.txHash,
    });
  } catch (err) {
    console.error("Header parse error:", err);
    return res.status(400).json({ error: "Invalid payment header" });
  }
});

app.listen(3000, () =>
  console.log("✅ x402 USDC demo server running on http://localhost:3000")
);
