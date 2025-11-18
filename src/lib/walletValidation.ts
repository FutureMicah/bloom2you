/**
 * Validates cryptocurrency wallet addresses by format
 * Prevents users from losing funds by sending to invalid addresses
 */

export const validateBitcoinAddress = (address: string): boolean => {
  // Bitcoin addresses: Legacy (1...), SegWit (3...), or Bech32 (bc1...)
  const btcRegex = /^(bc1|[13])[a-zA-HJ-NP-Z0-9]{25,62}$/;
  return btcRegex.test(address);
};

export const validateEthereumAddress = (address: string): boolean => {
  // Ethereum addresses: 0x followed by 40 hexadecimal characters
  const ethRegex = /^0x[a-fA-F0-9]{40}$/;
  return ethRegex.test(address);
};

export const validateTronAddress = (address: string): boolean => {
  // Tron addresses: T followed by 33 base58 characters
  const tronRegex = /^T[A-Za-z1-9]{33}$/;
  return tronRegex.test(address);
};

export const validateWalletAddress = (
  address: string,
  currency: string
): { isValid: boolean; error?: string } => {
  if (!address || address.trim().length === 0) {
    return { isValid: false, error: "Wallet address is required" };
  }

  const trimmedAddress = address.trim();

  switch (currency.toUpperCase()) {
    case "BTC":
    case "BITCOIN":
      if (!validateBitcoinAddress(trimmedAddress)) {
        return {
          isValid: false,
          error: "Invalid Bitcoin address format. Must start with 1, 3, or bc1",
        };
      }
      break;

    case "ETH":
    case "ETHEREUM":
    case "USDT": // Assuming ERC-20 USDT
    case "USDT-ERC20":
      if (!validateEthereumAddress(trimmedAddress)) {
        return {
          isValid: false,
          error: "Invalid Ethereum address format. Must start with 0x followed by 40 hex characters",
        };
      }
      break;

    case "TRX":
    case "TRON":
    case "USDT-TRC20":
      if (!validateTronAddress(trimmedAddress)) {
        return {
          isValid: false,
          error: "Invalid Tron address format. Must start with T followed by 33 characters",
        };
      }
      break;

    default:
      return {
        isValid: false,
        error: `Unsupported currency: ${currency}`,
      };
  }

  return { isValid: true };
};

export const getAddressExample = (currency: string): string => {
  switch (currency.toUpperCase()) {
    case "BTC":
    case "BITCOIN":
      return "e.g., bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh";
    case "ETH":
    case "ETHEREUM":
    case "USDT":
    case "USDT-ERC20":
      return "e.g., 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb";
    case "TRX":
    case "TRON":
    case "USDT-TRC20":
      return "e.g., TN3W4H6rK2ce4vX9YnFQHwKENnHjoxb3m9";
    default:
      return "";
  }
};
