// Data processing for Protocol Share chart
import { getProtocolFromContract, getProtocolColor } from './protocol-mapping.js';

export class LoanDataProcessor {
    constructor() {
        this.protocols = ['Gondi', 'NFTfi', 'X2Y2', 'Blend', 'Metastreet'];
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
        const protocolData = this.aggregateByProtocol(loans);
        
        return {
            protocols: protocolData
        };
    }

    // Helper function to parse repayment value
    parseRepaymentValue(repaymentStr) {
        if (!repaymentStr) return 0;
        
        // Check if it's a hex string (starts with letters)
        if (/^[0-9a-fA-F]+$/.test(repaymentStr) && repaymentStr.length > 10) {
            // Convert hex to decimal
            try {
                return parseInt(repaymentStr, 16) / 1e18; // Convert from wei to ETH
            } catch (e) {
                console.warn('Failed to parse hex repayment:', repaymentStr);
                return 0;
            }
        } else {
            // It's a decimal string
            try {
                return parseFloat(repaymentStr) / 1e18; // Convert from wei to ETH
            } catch (e) {
                console.warn('Failed to parse decimal repayment:', repaymentStr);
                return 0;
            }
        }
    }

    aggregateByProtocol(loans) {
        const protocolStats = {};
        
        // Initialize stats for each protocol
        this.protocols.forEach(protocol => {
            protocolStats[protocol] = {
                totalLoans: 0,
                totalRepayment: 0,
                totalPrincipal: 0,
                totalInterest: 0,
                avgAPR: 0,
                aprSum: 0,
                uniqueLenders: new Set(),
                uniqueBorrowers: new Set(),
                contracts: new Set()
            };
        });

        // Process each loan
        loans.forEach(loan => {
            const protocol = getProtocolFromContract(loan.contract);
            if (this.protocols.includes(protocol)) {
                protocolStats[protocol].totalLoans++;
                protocolStats[protocol].totalRepayment += this.parseRepaymentValue(loan.repayment);
                protocolStats[protocol].totalPrincipal += parseFloat(loan.principal) / 1e18; // Convert from wei
                protocolStats[protocol].totalInterest += parseFloat(loan.interest) / 1e18;
                protocolStats[protocol].aprSum += loan.apr;
                protocolStats[protocol].uniqueLenders.add(loan.lender);
                protocolStats[protocol].uniqueBorrowers.add(loan.borrower);
                protocolStats[protocol].contracts.add(loan.contract);
            }
        });

        // Calculate averages and format data
        const processedData = this.protocols.map(protocol => {
            const stats = protocolStats[protocol];
            const avgAPR = stats.totalLoans > 0 ? stats.aprSum / stats.totalLoans : 0;
            
            return {
                protocol: protocol,
                totalLoans: stats.totalLoans,
                totalRepayment: stats.totalRepayment,
                totalPrincipal: stats.totalPrincipal,
                totalInterest: stats.totalInterest,
                avgAPR: avgAPR,
                uniqueLenders: stats.uniqueLenders.size,
                uniqueBorrowers: stats.uniqueBorrowers.size,
                uniqueContracts: stats.contracts.size,
                // Calculate percentage of total (for chart)
                percentage: 0 // Will be calculated based on total
            };
        });

        // Calculate percentages based on total repayment
        const totalRepayment = processedData.reduce((sum, item) => sum + item.totalRepayment, 0);
        processedData.forEach(item => {
            item.percentage = totalRepayment > 0 ? (item.totalRepayment / totalRepayment) * 100 : 0;
        });

        return processedData;
    }

    getChartData(data) {
        const protocolData = data.protocols;
        
        return {
            legend: protocolData.map(item => item.protocol),
            series: protocolData.map((item, index) => ({
                name: item.protocol,
                type: 'line',
                stack: 'Total',
                areaStyle: {},
                emphasis: { focus: 'series' },
                itemStyle: { 
                    color: getProtocolColor(item.protocol)
                },
                data: [item.percentage] // For now, showing single value, can be expanded
            }))
        };
    }

    getProtocolStats(data, protocolName) {
        return data.protocols.find(p => p.protocol === protocolName) || null;
    }
} 