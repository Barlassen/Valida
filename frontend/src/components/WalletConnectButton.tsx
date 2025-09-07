import { useState } from 'react';

export default function WalletConnectButton() {
  const [account, setAccount] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const connectWallet = async () => {
    if (window.ethereum) {
      try {
        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        setAccount(accounts[0]);
        setError(null);
      } catch (err: any) {
        setError('Bağlantı reddedildi.');
      }
    } else {
      setError('MetaMask veya başka bir Ethereum cüzdanı bulunamadı.');
    }
  };

  return (
    <div>
      <button
        onClick={connectWallet}
        className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
      >
        {account ? `Bağlı: ${account.substring(0, 6)}...${account.substring(account.length - 4)}` : 'Cüzdanı Bağla'}
      </button>
      {error && <div className="text-red-500 mt-2">{error}</div>}
    </div>
  );
}
