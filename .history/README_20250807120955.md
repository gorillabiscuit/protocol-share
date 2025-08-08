# Protocol Share - Market Loans Chart

A data visualization project using Apache ECharts to display market loan data from real blockchain transactions. The application shows the distribution of NFT lending activity across major protocols in the market.

## Features

- **Real Data Integration**: Loads and processes data from `prod.market-loans.json`
- **Protocol-Based Analysis**: Categorizes loans by protocol contracts (Gondi, NFTfi, X2Y2, Blend, Metastreet)
- **Interactive Charts**: Apache ECharts with custom styling
- **Dark Theme**: Professional dark theme with custom colors
- **Responsive Design**: Works on all screen sizes
- **Export Functionality**: Save charts as images
- **Detailed Tooltips**: Shows comprehensive protocol statistics
- **Summary Statistics**: Overview cards showing total market metrics

## Supported Protocols

The application categorizes loans by the following major NFT lending protocols:

### Gondi
- Contract addresses: `0x29469395eAf6f95920E59F858042f0e28D98a20B`, `0xBd3531dA5CF5857e7CfAA92426877b022e612cf8`, `0xED5AF388653567Af2F388E6224dC7C4b3241C544`

### NFTfi
- Contract addresses: `0xf65B99CE6DC5F6c556172BCC0Ff27D3665a7d9A8`, `0x5Af0D9827E0c53E4799BB226655A1de152A425a5`, `0x524cAB2ec69124574082676e6F654a18df49A048`

### X2Y2
- Contract addresses: `0x8a90CAb2b38dba80c64b7734e58Ee1dB38B8992e`, `0xD3D9ddd0CF0A5F0BFB8f7fcEAe075DF687eAEBaB`

### Blend
- Contract addresses: `0x478f6F994C6fb3cf3e444a489b3AD9edB8cCaE16`, `0x89bc08BA00f135d608bc335f6B33D7a9ABCC98aF`, `0x81b2F8Fc75Bab64A6b144aa6d2fAa127B4Fa7fD9`

### Metastreet
- Contract addresses: `0x60E4d786628Fea6478F785A6d7e704777c86a7c6`, `0x23581767a106ae21c074b2276D25e5C3e136a68b`, `0xB6a37b5d14D502c3Ab0Ae6f3a0E058BC9517786e`

## Getting Started

### Prerequisites

- Node.js (version 16 or higher)
- npm

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

### Development

Start the development server:
```bash
npm run dev
```

The application will be available at `http://localhost:5173`

### Build

Build for production:
```bash
npm run build
```

### Preview

Preview the production build:
```bash
npm run preview
```

## Project Structure

```
├── index.html              # Main HTML file with chart and stats
├── data-processor.js       # Data processing logic
├── protocol-mapping.js     # Protocol contract mappings
├── package.json            # Project dependencies and scripts
├── README.md              # Project documentation
├── .env                   # Environment variables (API keys)
└── prod.market-loans.json # Raw loan data
```

## Chart Features

- **Protocol Distribution**: Shows each protocol's share of total lending volume
- **Statistics Display**: Total loans, principal, interest, and average APR per protocol
- **Color Coding**: Each protocol has a unique color for easy identification
- **Interactive Elements**: Hover for detailed protocol information
- **Summary Cards**: Overview of total market metrics

## Data Processing

The application processes loan data to calculate:
- Total number of loans per protocol
- Total principal amount (converted from wei to ETH)
- Total interest earned/paid per protocol
- Average APR across all loans per protocol
- Percentage distribution of total volume
- Unique lenders and borrowers per protocol
- Number of contracts per protocol

## Technologies Used

- Apache ECharts 5.4.3
- Vite (Development server)
- HTML5/CSS3/JavaScript (ES6 modules)
- JSON data processing 