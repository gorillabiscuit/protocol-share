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
        const timeSeriesData = this.createTimeSeriesData(loans);
        
        return {
            protocols: timeSeriesData.protocols,
            timeSeries: timeSeriesData.timeSeries,
            dateRange: timeSeriesData.dateRange
        };
    }

    // Helper function to parse repayment value
    parseRepaymentValue(repaymentStr) {
        if (!repaymentStr) return 0;
        
        // Check if it's a hex string (starts with letters)
        if (/^[0-9a-fA-F]+$/.test(repaymentStr) && repaymentStr.length > 10) {
            // Convert hex to decimal - these are in wei
            try {
                return parseInt(repaymentStr, 16) / 1e18; // Convert from wei to ETH
            } catch (e) {
                console.warn('Failed to parse hex repayment:', repaymentStr);
                return 0;
            }
        } else {
            // It's a decimal string - check if it's gwei or wei
            try {
                const decimalValue = parseFloat(repaymentStr);
                
                // If the value is very small (< 1e-6), it's likely in wei
                if (decimalValue < 1e-6) {
                    return decimalValue / 1e18; // Convert from wei to ETH
                } else {
                    return decimalValue / 1e9; // Convert from gwei to ETH
                }
            } catch (e) {
                console.warn('Failed to parse decimal repayment:', repaymentStr);
                return 0;
            }
        }
    }

    // Parse date from MongoDB date format
    parseDate(dateObj) {
        if (!dateObj || !dateObj.$date) return null;
        return new Date(dateObj.$date);
    }

    // Format date for display
    formatDate(date) {
        return date.toISOString().split('T')[0]; // YYYY-MM-DD format
    }

    createTimeSeriesData(loans) {
        const protocolStats = {};
        const allDates = new Set();
        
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
                contracts: new Set(),
                dailyData: {} // Will store daily aggregated data
            };
        });

        // Process each loan
        loans.forEach(loan => {
            const protocol = getProtocolFromContract(loan.contract);
            if (this.protocols.includes(protocol)) {
                const repaidDate = this.parseDate(loan.repaidAt);
                if (repaidDate) {
                    const dateKey = this.formatDate(repaidDate);
                    allDates.add(dateKey);
                    
                    const stats = protocolStats[protocol];
                    stats.totalLoans++;
                    const repaymentAmount = this.parseRepaymentValue(loan.repayment);
                    stats.totalRepayment += repaymentAmount;
                    stats.totalPrincipal += parseFloat(loan.principal) / 1e18;
                    stats.totalInterest += parseFloat(loan.interest) / 1e18;
                    stats.aprSum += loan.apr;
                    stats.uniqueLenders.add(loan.lender);
                    stats.uniqueBorrowers.add(loan.borrower);
                    stats.contracts.add(loan.contract);
                    
                    // Aggregate daily data
                    if (!stats.dailyData[dateKey]) {
                        stats.dailyData[dateKey] = {
                            loans: 0,
                            repayment: 0,
                            principal: 0,
                            interest: 0
                        };
                    }
                    stats.dailyData[dateKey].loans++;
                    stats.dailyData[dateKey].repayment += repaymentAmount;
                    stats.dailyData[dateKey].principal += parseFloat(loan.principal) / 1e18;
                    stats.dailyData[dateKey].interest += parseFloat(loan.interest) / 1e18;
                }
            }
        });

        // Sort dates
        const sortedDates = Array.from(allDates).sort();
        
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
                dailyData: stats.dailyData
            };
        });

        // Create time series data for chart
        const timeSeries = this.protocols.map(protocol => {
            const protocolData = processedData.find(p => p.protocol === protocol);
            const data = sortedDates.map(date => {
                const dailyData = protocolData.dailyData[date] || { repayment: 0 };
                return dailyData.repayment;
            });
            
            return {
                name: protocol,
                type: 'line',
                stack: 'Total',
                areaStyle: {},
                emphasis: { focus: 'series' },
                itemStyle: { 
                    color: getProtocolColor(protocol)
                },
                data: data
            };
        });

        return {
            protocols: processedData,
            timeSeries: timeSeries,
            dateRange: sortedDates
        };
    }

    getChartData(data) {
        return {
            legend: this.protocols,
            series: data.timeSeries,
            xAxisData: data.dateRange
        };
    }

    getProtocolStats(data, protocolName) {
        return data.protocols.find(p => p.protocol === protocolName) || null;
    }
} 