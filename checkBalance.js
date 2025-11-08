// checkBalance.js
import { ethers } from "ethers";
import dotenv from "dotenv";
dotenv.config();

const provider = new ethers.JsonRpcProvider(process.env.ALCHEMY_URL);

const ERC20_ABI = ["function balanceOf(address) view returns (uint256)"];

const USDC = process.env.USDC_CONTRACT;
const walletAddress = new ethers.Wallet(process.env.PRIVATE_KEY).address;

async function checkBalance() {
  const usdc = new ethers.Contract(USDC, ERC20_ABI, provider);
  const balance = await usdc.balanceOf(walletAddress);
  console.log(`💰 USDC Balance of ${walletAddress}:`, ethers.formatUnits(balance, 6), "USDC");
}

checkBalance();
