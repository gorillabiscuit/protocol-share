import { LoanDataProcessor } from './data-processor.js';

// Test the time-series data processing with sample data
const sampleLoans = [
    {
        contract: "0x29469395eAf6f95920E59F858042f0e28D98a20B", // Gondi
        principal: "50000000000000000000",
        repayment: "50616438356164383561", // Hex value
        interest: "616438356164383561",
        apr: 15,
        lender: "0x123",
        borrower: "0x456",
        repaidAt: {
            "$date": "2024-10-03T15:05:47.000Z"
        }
    },
    {
        contract: "0xf65B99CE6DC5F6c556172BCC0Ff27D3665a7d9A8", // NFTfi
        principal: "9000000000",
        repayment: "9110958904", // Decimal value
        interest: "110958904",
        apr: 15,
        lender: "0x789",
        borrower: "0xabc",
        repaidAt: {
            "$date": "2024-09-26T18:09:11.000Z"
        }
    },
    {
        contract: "0x29469395eAf6f95920E59F858042f0e28D98a20B", // Gondi again
        principal: "30000000000000000000",
        repayment: "30316438356164383561",
        interest: "316438356164383561",
        apr: 12,
        lender: "0xdef",
        borrower: "0xghi",
        repaidAt: {
            "$date": "2024-10-03T15:05:47.000Z" // Same date as first Gondi loan
        }
    }
];

async function testTimeSeriesProcessing() {
    const processor = new LoanDataProcessor();
    
    // Test date parsing
    console.log('Testing date parsing:');
    const date1 = processor.parseDate({ "$date": "2024-10-03T15:05:47.000Z" });
    console.log('Date 1:', date1, 'Formatted:', processor.formatDate(date1));
    
    // Test data processing
    const result = processor.processData(sampleLoans);
    console.log('\nProcessed time-series data:');
    console.log('Date range:', result.dateRange);
    console.log('Protocols:', result.protocols.map(p => p.protocol));
    
    result.protocols.forEach(p => {
        console.log(`\n${p.protocol}:`);
        console.log(`  Total loans: ${p.totalLoans}`);
        console.log(`  Total repayment: ${p.totalRepayment.toFixed(2)} ETH`);
        console.log(`  Daily data keys:`, Object.keys(p.dailyData));
    });
    
    // Test chart data
    const chartData = processor.getChartData(result);
    console.log('\nChart data:');
    console.log('X-axis data points:', chartData.xAxisData.length);
    console.log('Series:', chartData.series.map(s => `${s.name}: ${s.data.length} data points`));
}

testTimeSeriesProcessing().catch(console.error); 