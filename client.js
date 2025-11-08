// client.js
import axios from "axios";
import { ethers } from "ethers";
import dotenv from "dotenv";
dotenv.config();

const provider = new ethers.JsonRpcProvider(process.env.ALCHEMY_URL);
const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);

const ERC20_ABI = ["function transfer(address,uint256) returns (bool)"];

async function getData() {
  try {
    const res = await axios.get("http://localhost:3000/api/data");
    console.log("✅ Got data:", res.data);
  } catch (err) {
    if (err.response?.status === 402) {
      const req = err.response.data.paymentRequirements[0];
      console.log("💰 Payment required:", req);

      const usdc = new ethers.Contract(req.contract, ERC20_ABI, wallet);
      const amount = ethers.parseUnits(req.amount.toString(), 6);

      console.log(`➡️ Sending ${req.amount} ${req.token} to ${req.address} ...`);
      const tx = await usdc.transfer(req.address, amount);
      console.log("⏳ Waiting for confirmation …");
      await tx.wait();
      console.log("✅ Confirmed:", tx.hash);

      // Retry with payment proof
      const paid = await axios.get("http://localhost:3000/api/data", {
        headers: {
          "X-PAYMENT": JSON.stringify({
            txHash: tx.hash,
            network: req.network,
            token: req.token,
            type: "erc20",
          }),
        },
      });
      console.log("✅ Access granted:", paid.data);
    } else {
      console.error("❌", err.message);
    }
  }
}

getData();
