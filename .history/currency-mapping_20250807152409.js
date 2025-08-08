// Currency contract mapping and conversion rates
export const CURRENCY_MAPPING = {
    // Wrapped Ether (WETH) - 1 WETH = 1 ETH
    '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2': {
        name: 'WETH',
        symbol: 'WETH',
        decimals: 18,
        // We'll need to get current ETH price for USD conversion
        usdRate: null // Will be fetched dynamically
    },
    
    // USD Coin (USDC)
    '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48': {
        name: 'USDC',
        symbol: 'USDC',
        decimals: 6,
        usdRate: 1.0 // 1 USDC = 1 USD
    },
    
    // Dai (DAI)
    '0x6B175474E89094C44Da98b954EedeAC495271d0F': {
        name: 'DAI',
        symbol: 'DAI',
        decimals: 18,
        usdRate: 1.0 // 1 DAI ≈ 1 USD (stablecoin)
    }
};

// Function to get currency info from contract address
export function getCurrencyFromContract(contractAddress) {
    return CURRENCY_MAPPING[contractAddress] || {
        name: 'Unknown',
        symbol: 'UNKNOWN',
        decimals: 18,
        usdRate: 0
    };
}

// Function to convert token amount to USD
export function convertToUSD(amount, currencyContract, ethPriceUSD = 2000) {
    const currency = getCurrencyFromContract(currencyContract);
    
    if (!currency) return 0;
    
    // Convert from wei/gwei to token units
    const tokenAmount = amount / Math.pow(10, currency.decimals);
    
    // Convert to USD
    if (currency.symbol === 'WETH') {
        return tokenAmount * ethPriceUSD;
    } else if (currency.symbol === 'USDC' || currency.symbol === 'DAI') {
        return tokenAmount * currency.usdRate;
    }
    
    return 0;
}

// Function to get current ETH price (placeholder - would need API call)
export async function getETHPrice() {
    // In a real implementation, this would fetch from CoinGecko or similar
    // For now, using a reasonable estimate
    return 2000; // $2000 per ETH
} 