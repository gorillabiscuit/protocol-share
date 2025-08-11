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

    // Blend contracts
    '0x478f6F994C6fb3cf3e444a489b3AD9edB8cCaE16': 'Blend',
    '0x89bc08BA00f135d608bc335f6B33D7a9ABCC98aF': 'Blend',
    '0x81b2F8Fc75Bab64A6b144aa6d2fAa127B4Fa7fD9': 'Blend',

    // Other known contracts
    '0xBC4CA0EdA7647A8aB7C2061c2E118A18a936f13D': 'BAYC', // Bored Ape Yacht Club
    '0x8821BeE2ba0dF28761AffF119D66390D594CD280': 'Other',
    '0x769272677faB02575E84945F03Eca517ACc544Cc': 'Other',
    '0xaCF63E56fd08970b43401492a02F6F38B6635C91': 'Other',
    '0xd4e4078ca3495DE5B1d4dB434BEbc5a986197782': 'Other',

    // Default for unknown contracts
    '0xb7F7F6C52F2e2fdb1963Eab30438024864c313F6': 'Other' // This appears frequently
};

// Protocol colors for consistent styling using the extracted color palette
export const PROTOCOL_COLORS = {
    'Gondi': '#CB2B83',      // Pink/Magenta
    'NFTfi': '#FFD666',      // Golden Yellow
    'Blend': '#E5A065',      // Orange/Peach
    'BAYC': '#58B99E',       // Teal/Green
    'Other': '#4884BC'       // Blue
};

// Function to get protocol name from contract address
export function getProtocolFromContract(contractAddress) {
    return PROTOCOL_MAPPING[contractAddress] || 'Unknown';
}

// Function to get protocol color
export function getProtocolColor(protocolName) {
    return PROTOCOL_COLORS[protocolName] || '#6A6A6A';
} 