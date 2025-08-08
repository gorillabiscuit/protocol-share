// Data processing for Protocol Share chart
export class LoanDataProcessor {
    constructor() {
        this.topLenderWallets = [
            '0x352E35C1d284a6e9DD610111799e6D55b7394266',
            '0x7EB29Af9Bab59B56C6Ed152C3d583a8E742b8d0D',
            '0xAC8D0cA4E7F718Ce6dB55bDF4BCFE62a29cD8dA0'
        ];
        
        this.topBorrowerWallets = [
            '0xD79b937791724e47F193f67162B92cDFbF7ABDFd',
            '0xCffC336E6D019C1aF58257A0b10bf2146a3f42A4',
            '0x1DA5331994e781AB0E2AF9f85bfce2037A514170'
        ];
    }

    async loadData() {
        try {
            const response = await fetch('./prod.market-loans.json');
            const data = await response.json();
            return this.processData(data);
        } catch (error) {
            console.error('Error loading data:', error);
            return null;
        }
    }

    processData(loans) {
        const lenderData = this.aggregateByWallet(loans, 'lender', this.topLenderWallets);
        const borrowerData = this.aggregateByWallet(loans, 'borrower', this.topBorrowerWallets);
        
        return {
            lender: lenderData,
            borrower: borrowerData
        };
    }

    aggregateByWallet(loans, field, targetWallets) {
        const walletStats = {};
        
        // Initialize stats for each wallet
        targetWallets.forEach(wallet => {
            walletStats[wallet] = {
                totalLoans: 0,
                totalPrincipal: 0,
                totalInterest: 0,
                avgAPR: 0,
                aprSum: 0
            };
        });

        // Process each loan
        loans.forEach(loan => {
            const wallet = loan[field];
            if (targetWallets.includes(wallet)) {
                walletStats[wallet].totalLoans++;
                walletStats[wallet].totalPrincipal += parseFloat(loan.principal) / 1e18; // Convert from wei
                walletStats[wallet].totalInterest += parseFloat(loan.interest) / 1e18;
                walletStats[wallet].aprSum += loan.apr;
            }
        });

        // Calculate averages and format data
        const processedData = targetWallets.map(wallet => {
            const stats = walletStats[wallet];
            const avgAPR = stats.totalLoans > 0 ? stats.aprSum / stats.totalLoans : 0;
            
            return {
                wallet: wallet,
                totalLoans: stats.totalLoans,
                totalPrincipal: stats.totalPrincipal,
                totalInterest: stats.totalInterest,
                avgAPR: avgAPR,
                // Calculate percentage of total (for chart)
                percentage: 0 // Will be calculated based on total
            };
        });

        // Calculate percentages
        const totalPrincipal = processedData.reduce((sum, item) => sum + item.totalPrincipal, 0);
        processedData.forEach(item => {
            item.percentage = totalPrincipal > 0 ? (item.totalPrincipal / totalPrincipal) * 100 : 0;
        });

        return processedData;
    }

    getChartData(data, type) {
        const sourceData = type === 'lender' ? data.lender : data.borrower;
        
        return {
            legend: sourceData.map(item => item.wallet.substring(0, 8) + '...'),
            series: sourceData.map((item, index) => ({
                name: item.wallet.substring(0, 8) + '...',
                type: 'line',
                stack: 'Total',
                areaStyle: {},
                emphasis: { focus: 'series' },
                itemStyle: { 
                    color: this.getColor(index)
                },
                data: [item.percentage] // For now, showing single value, can be expanded
            }))
        };
    }

    getColor(index) {
        const colors = ['#CB2B83', '#FF5630', '#FFAB00', '#8E33FF', '#00B8D9'];
        return colors[index % colors.length];
    }
} 