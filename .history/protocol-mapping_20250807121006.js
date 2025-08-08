// Protocol contract mapping
// This maps contract addresses to their respective protocols
export const PROTOCOL_MAPPING = {
    // Gondi contracts (v2, v3, etc.)
    '0x29469395eAf6f95920E59F858042f0e28D98a20B': 'Gondi',
    '0xBd3531dA5CF5857e7CfAA92426877b022e612cf8': 'Gondi',
    '0xED5AF388653567Af2F388E6224dC7C4b3241C544': 'Gondi',
    
    // NFTfi contracts
    '0xf65B99CE6DC5F6c556172BCC0Ff27D3665a7d9A8': 'NFTfi',
    '0x5Af0D9827E0c53E4799BB226655A1de152A425a5': 'NFTfi',
    '0x524cAB2ec69124574082676e6F654a18df49A048': 'NFTfi',
    
    // X2Y2 contracts
    '0x8a90CAb2b38dba80c64b7734e58Ee1dB38B8992e': 'X2Y2',
    '0xD3D9ddd0CF0A5F0BFB8f7fcEAe075DF687eAEBaB': 'X2Y2',
    
    // Blend contracts
    '0x478f6F994C6fb3cf3e444a489b3AD9edB8cCaE16': 'Blend',
    '0x89bc08BA00f135d608bc335f6B33D7a9ABCC98aF': 'Blend',
    '0x81b2F8Fc75Bab64A6b144aa6d2fAa127B4Fa7fD9': 'Blend',
    
    // Metastreet contracts
    '0x60E4d786628Fea6478F785A6d7e704777c86a7c6': 'Metastreet',
    '0x23581767a106ae21c074b2276D25e5C3e136a68b': 'Metastreet',
    '0xB6a37b5d14D502c3Ab0Ae6f3a0E058BC9517786e': 'Metastreet',
    
    // Other known contracts
    '0xBC4CA0EdA7647A8aB7C2061c2E118A18a936f13D': 'BAYC', // Bored Ape Yacht Club
    '0x8821BeE2ba0dF28761AffF119D66390D594CD280': 'Other',
    '0x769272677faB02575E84945F03Eca517ACc544Cc': 'Other',
    '0xaCF63E56fd08970b43401492a02F6F38B6635C91': 'Other',
    '0xd4e4078ca3495DE5B1d4dB434BEbc5a986197782': 'Other',
    
    // Default for unknown contracts
    '0xb7F7F6C52F2e2fdb1963Eab30438024864c313F6': 'Other' // This appears frequently
};

// Protocol colors for consistent styling
export const PROTOCOL_COLORS = {
    'Gondi': '#CB2B83',
    'NFTfi': '#FF5630', 
    'X2Y2': '#FFAB00',
    'Blend': '#8E33FF',
    'Metastreet': '#00B8D9',
    'BAYC': '#FF6B35',
    'Other': '#6A6A6A'
};

// Function to get protocol name from contract address
export function getProtocolFromContract(contractAddress) {
    return PROTOCOL_MAPPING[contractAddress] || 'Unknown';
}

// Function to get protocol color
export function getProtocolColor(protocolName) {
    return PROTOCOL_COLORS[protocolName] || '#6A6A6A';
} 