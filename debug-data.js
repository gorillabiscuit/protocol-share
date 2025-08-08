// Debug script to inspect the data being generated
import { LoanDataProcessor } from './data-processor.js';
import { readFileSync } from 'fs';

async function debugData() {
    const processor = new LoanDataProcessor();
    
    try {
        // Read the JSON file directly
        const jsonData = JSON.parse(readFileSync('./prod.market-loans.json', 'utf8'));
        console.log('=== RAW DATA ===');
        console.log('Total loans:', jsonData.length);
        console.log('Sample loan:', jsonData[0]);
        
        const data = processor.processData(jsonData);
        console.log('\n=== PROCESSED DATA ===');
        console.log('Protocols:', data.protocols.map(p => p.protocol));
        console.log('Date range:', data.dateRange.length, 'dates');
        console.log('First 5 dates:', data.dateRange.slice(0, 5));
        
        console.log('\n=== TIME SERIES DATA ===');
        data.timeSeries.forEach(series => {
            console.log(`${series.name}:`);
            console.log('  - Data points:', series.data.length);
            console.log('  - First 5 values:', series.data.slice(0, 5));
            console.log('  - Max value:', Math.max(...series.data));
            console.log('  - Non-zero values:', series.data.filter(v => v > 0).length);
            console.log('  - Type:', series.type);
            console.log('  - Stack:', series.stack);
            console.log('  - AreaStyle:', series.areaStyle);
        });
        
        console.log('\n=== CHART DATA ===');
        const chartData = processor.getChartData(data);
        console.log('Legend:', chartData.legend);
        console.log('X-axis data points:', chartData.xAxisData.length);
        console.log('Series count:', chartData.series.length);
        
        chartData.series.forEach((series, index) => {
            console.log(`Series ${index} (${series.name}):`);
            console.log('  - Type:', series.type);
            console.log('  - Stack:', series.stack);
            console.log('  - Data length:', series.data.length);
            console.log('  - First 5 values:', series.data.slice(0, 5));
        });
        
    } catch (error) {
        console.error('Error debugging data:', error);
    }
}

debugData();
