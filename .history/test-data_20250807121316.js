import { LoanDataProcessor } from './data-processor.js';
import fs from 'fs';

// Test the data processing with sample data
const sampleLoans = [
    {
        contract: "0x29469395eAf6f95920E59F858042f0e28D98a20B", // Gondi
        principal: "50000000000000000000",
        repayment: "50616438356164383561", // Hex value
        interest: "616438356164383561",
        apr: 15,
        lender: "0x123",
        borrower: "0x456"
    },
    {
        contract: "0xf65B99CE6DC5F6c556172BCC0Ff27D3665a7d9A8", // NFTfi
        principal: "9000000000",
        repayment: "9110958904", // Decimal value
        interest: "110958904",
        apr: 15,
        lender: "0x789",
        borrower: "0xabc"
    }
];

async function testDataProcessing() {
    const processor = new LoanDataProcessor();
    
    // Test repayment parsing
    console.log('Testing repayment parsing:');
    console.log('Hex value:', processor.parseRepaymentValue('50616438356164383561'));
    console.log('Decimal value:', processor.parseRepaymentValue('9110958904'));
    
    // Test data processing
    const result = processor.processData(sampleLoans);
    console.log('\nProcessed data:');
    result.protocols.forEach(p => {
        console.log(`${p.protocol}: ${p.totalLoans} loans, ${p.totalRepayment.toFixed(2)} ETH repayment`);
    });
}

testDataProcessing().catch(console.error); 