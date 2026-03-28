import React, { useState } from "react";
import { ethers } from "ethers";
import "./App.css";

const SPLIT_PAYMENT_ADDRESS = "0xB39d3B725721B0E9D080caD7f24eaE34aeC732A8";
const USDC_ADDRESS = "0x3600000000000000000000000000000000000000";

const SPLIT_PAYMENT_ABI = [
  "function splitPayment(address[] memory recipients, uint256 totalAmount) public"
];

const USDC_ABI = [
  "function approve(address spender, uint256 amount) public returns (bool)",
  "function allowance(address owner, address spender) external view returns (uint256)",
  "function balanceOf(address account) external view returns (uint256)"
];

function App() {
  const [walletAddress, setWalletAddress] = useState("");
  const [recipients, setRecipients] = useState([""]);
  const [totalAmount, setTotalAmount] = useState("");
  const [status, setStatus] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const connectWallet = async () => {
    if (!window.ethereum) {
      alert("MetaMask not found! Please install it.");
      return;
    }
    try {
      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts"
      });
      setWalletAddress(accounts[0]);
      setStatus("✅ Wallet connected!");
    } catch (error) {
      setStatus("❌ Failed to connect wallet.");
    }
  };

  const addRecipient = () => setRecipients([...recipients, ""]);

  const removeRecipient = (index) => {
    const updated = recipients.filter((_, i) => i !== index);
    setRecipients(updated);
  };

  const updateRecipient = (index, value) => {
    const updated = [...recipients];
    updated[index] = value;
    setRecipients(updated);
  };

  const handleSplitPayment = async () => {
    if (!walletAddress) {
      setStatus("❌ Please connect your wallet first.");
      return;
    }
    if (!totalAmount || isNaN(totalAmount) || Number(totalAmount) <= 0) {
      setStatus("❌ Please enter a valid amount.");
      return;
    }
    if (recipients.some((r) => !r)) {
      setStatus("❌ Please fill in all recipient addresses.");
      return;
    }

    try {
      setIsLoading(true);
      setStatus("⏳ Preparing transaction...");

      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();

      const usdcContract = new ethers.Contract(USDC_ADDRESS, USDC_ABI, signer);
      const splitContract = new ethers.Contract(SPLIT_PAYMENT_ADDRESS, SPLIT_PAYMENT_ABI, signer);

      // USDC has 6 decimals
      const amount = ethers.parseUnits(totalAmount, 6);

      // Step 1 - Approve
      setStatus("⏳ Step 1 of 2 — Approving USDC... Check MetaMask!");
      const approveTx = await usdcContract.approve(
        SPLIT_PAYMENT_ADDRESS,
        amount,
        { gasLimit: 100000 }
      );
      await approveTx.wait();
      setStatus("✅ Approved! Moving to step 2...");

      // Step 2 - Split
      setStatus("⏳ Step 2 of 2 — Splitting payment... Check MetaMask!");
      const splitTx = await splitContract.splitPayment(
        recipients,
        amount,
        { gasLimit: 200000 }
      );
      await splitTx.wait();

      setStatus(`✅ Payment split successfully between ${recipients.length} recipients!`);
    } catch (error) {
      console.error(error);
      setStatus(`❌ Error: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="app">
      <h1>💸 Split Payment App</h1>
      <p className="subtitle">Powered by Arc Testnet & USDC</p>

      <div className="card">
        {walletAddress ? (
          <p className="wallet-address">
            🔗 Connected: {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}
          </p>
        ) : (
          <button className="btn-primary" onClick={connectWallet}>
            Connect Wallet
          </button>
        )}
      </div>

      <div className="card">
        <h2>Total Amount (USDC)</h2>
        <input
          type="number"
          placeholder="e.g. 5"
          value={totalAmount}
          onChange={(e) => setTotalAmount(e.target.value)}
          className="input"
        />
      </div>

      <div className="card">
        <h2>Recipients</h2>
        {recipients.map((recipient, index) => (
          <div key={index} className="recipient-row">
            <input
              type="text"
              placeholder={`Wallet address ${index + 1}`}
              value={recipient}
              onChange={(e) => updateRecipient(index, e.target.value)}
              className="input"
            />
            {recipients.length > 1 && (
              <button className="btn-remove" onClick={() => removeRecipient(index)}>
                ✕
              </button>
            )}
          </div>
        ))}
        <button className="btn-secondary" onClick={addRecipient}>
          + Add Recipient
        </button>
      </div>

      <div className="card">
        <button
          className="btn-primary"
          onClick={handleSplitPayment}
          disabled={isLoading}
        >
          {isLoading ? "Processing..." : "Split & Send 💸"}
        </button>
      </div>

      {status && <div className="status">{status}</div>}
    </div>
  );
}

export default App;