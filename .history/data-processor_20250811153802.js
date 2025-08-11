// Data processing for Protocol Share chart
import { getProtocolFromContract, getProtocolColor } from './protocol-mapping.js';
import { convertToUSD, getCurrencyFromContract } from './currency-mapping.js';

export class LoanDataProcessor {
    constructor() {
        this.protocols = ['Gondi', 'NFTfi', 'Blend']; // Removed X2Y2 and Metastreet since they have no data
        this.ethPriceUSD = 2000; // Default ETH price, could be fetched dynamically
        this.rawData = null; // Store raw data in memory instead of localStorage
        
        // Wallet sets
        this.lenderWallets = [
            '0x352E35C1d284a6e9DD610111799e6D55b7394266',
            '0x7EB29Af9Bab59B56C6Ed152C3d583a8E742b8d0D', 
            '0xAC8D0cA4E7F718Ce6dB55bDF4BCFE62a29cD8dA0'
        ];
        
        this.borrowerWallets = [
            '0xD79b937791724e47F193f67162B92cDFbF7ABDFd',
            '0xCffC336E6D019C1aF58257A0b10bf2146a3f42A4',
            '0x1DA5331994e781AB0E2AF9f85bfce2037A514170'
        ];
    }

    async loadData(timeRange = 30, dataset = 'lender') {
        try {
            // Only fetch data if we don't have it in memory
            if (!this.rawData) {
                const response = await fetch('./prod.market-loans.json');
                this.rawData = await response.json();
            }
            
            return this.processData(this.rawData, timeRange, dataset);
        } catch (error) {
            console.error('Error loading data:', error);
            return null;
        }
    }

    processData(loans, timeRange = 30, dataset = 'lender') {
        const timeSeriesData = this.createTimeSeriesData(loans, timeRange, dataset);

        return {
            protocols: timeSeriesData.protocols,
            timeSeries: timeSeriesData.timeSeries,
            dateRange: timeSeriesData.dateRange
        };
    }

    // Helper function to parse repayment value and convert to USD
    parseRepaymentValueUSD(repaymentStr, currencyContract) {
        if (!repaymentStr) return 0;
        
        let amount = 0;
        
        // Check if it's a hex string (starts with letters)
        if (/^[0-9a-fA-F]+$/.test(repaymentStr) && repaymentStr.length > 10) {
            // Convert hex to decimal
            try {
                amount = parseInt(repaymentStr, 16);
            } catch (e) {
                console.warn('Failed to parse hex repayment:', repaymentStr);
                return 0;
            }
        } else {
            // It's a decimal string
            try {
                amount = parseFloat(repaymentStr);
            } catch (e) {
                console.warn('Failed to parse decimal repayment:', repaymentStr);
                return 0;
            }
        }
        
        // Convert to USD
        return convertToUSD(amount, currencyContract, this.ethPriceUSD);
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

    createTimeSeriesData(loans, timeRange = 30, dataset = 'lender') {
        const protocolStats = {};
        const allDates = new Set();

        // Initialize stats for each protocol
        this.protocols.forEach(protocol => {
            protocolStats[protocol] = {
                totalLoans: 0,
                totalRepaymentUSD: 0,
                totalPrincipalUSD: 0,
                totalInterestUSD: 0,
                avgAPR: 0,
                aprSum: 0,
                uniqueLenders: new Set(),
                uniqueBorrowers: new Set(),
                contracts: new Set(),
                currencies: new Set(),
                dailyData: {} // Will store daily aggregated data
            };
        });

        // Calculate date range based on timeRange parameter
        // Use the last loan start date as our hardcoded reference point
        const referenceDate = new Date('2025-08-07'); // Last loan start date
        console.log('Using hardcoded reference date:', referenceDate.toISOString().split('T')[0]);
        
        let startDate;
        
        if (timeRange === 'all') {
            startDate = new Date(0); // Beginning of time
        } else {
            const days = parseInt(timeRange);
            // Calculate start date relative to the hardcoded reference date
            startDate = new Date(referenceDate.getTime() - (days * 24 * 60 * 60 * 1000));
        }
        
        console.log('Filtering data from:', startDate.toISOString().split('T')[0], 'to', referenceDate.toISOString().split('T')[0]);

        // Filter loans based on dataset type
        const filteredLoans = loans.filter(loan => {
            if (dataset === 'lender') {
                return this.lenderWallets.includes(loan.lender);
            } else if (dataset === 'borrower') {
                return this.borrowerWallets.includes(loan.borrower);
            }
            return true; // Include all loans if no dataset specified
        });

        console.log(`Filtered to ${filteredLoans.length} loans for ${dataset} dataset`);

        // Step 1: Process each loan and expand it into its active days
        filteredLoans.forEach(loan => {
            const protocol = getProtocolFromContract(loan.contract);
            if (this.protocols.includes(protocol)) {
                const loanStartDate = this.parseDate(loan.startedAt);
                const loanEndDate = this.parseDate(loan.repaidAt) || this.parseDate(loan.endsAt);
                
                if (loanStartDate && loanEndDate) {
                    const stats = protocolStats[protocol];
                    stats.totalLoans++;

                    // Convert principal to USD
                    const principalUSD = convertToUSD(parseFloat(loan.principal), loan.currency, this.ethPriceUSD);
                    const repaymentUSD = this.parseRepaymentValueUSD(loan.repayment, loan.currency);
                    const interestUSD = convertToUSD(parseFloat(loan.interest), loan.currency, this.ethPriceUSD);

                    stats.totalRepaymentUSD += repaymentUSD;
                    stats.totalPrincipalUSD += principalUSD;
                    stats.totalInterestUSD += interestUSD;
                    stats.aprSum += loan.apr;
                    stats.uniqueLenders.add(loan.lender);
                    stats.uniqueBorrowers.add(loan.borrower);
                    stats.contracts.add(loan.contract);
                    stats.currencies.add(loan.currency);

                    // Step 2: Mark this loan as active for every day in its duration
                    let currentDate = new Date(loanStartDate);
                    while (currentDate <= loanEndDate) {
                        const dateKey = this.formatDate(currentDate);
                        allDates.add(dateKey);

                        if (!stats.dailyData[dateKey]) {
                            stats.dailyData[dateKey] = {
                                loans: 0,
                                activePrincipalUSD: 0,
                                repaymentUSD: 0,
                                principalUSD: 0,
                                interestUSD: 0
                            };
                        }
                        
                        // Add this loan's principal to the active volume for this day
                        stats.dailyData[dateKey].activePrincipalUSD += principalUSD;
                        stats.dailyData[dateKey].principalUSD += principalUSD;
                        stats.dailyData[dateKey].repaymentUSD += repaymentUSD;
                        stats.dailyData[dateKey].interestUSD += interestUSD;
                        
                        // Count this loan as active on this day
                        stats.dailyData[dateKey].loans++;

                        // Move to next day
                        currentDate.setDate(currentDate.getDate() + 1);
                    }
                }
            }
        });

        // Sort dates and filter to only include dates within the time range for display
        const sortedDates = Array.from(allDates).sort().filter(dateStr => {
            const date = new Date(dateStr);
            return date >= startDate && date <= referenceDate; // Cap at reference date (2025-08-07)
        });

        console.log('Date range after filtering:', {
            totalDates: sortedDates.length,
            firstDate: sortedDates[0],
            lastDate: sortedDates[sortedDates.length - 1],
            timeRange: timeRange
        });

        // Step 3: Calculate daily totals across all protocols
        const dailyTotals = {};
        sortedDates.forEach(date => {
            dailyTotals[date] = 0;
            this.protocols.forEach(protocol => {
                const stats = protocolStats[protocol];
                const dailyData = stats.dailyData[date];
                if (dailyData) {
                    dailyTotals[date] += dailyData.activePrincipalUSD;
                }
            });
        });

        // Step 4: Calculate percentages for each protocol per day
        const timeSeries = this.protocols.map(protocol => {
            const protocolData = protocolStats[protocol];
            const data = sortedDates.map(date => {
                const dailyData = protocolData.dailyData[date];
                const totalForDate = dailyTotals[date];
                
                if (dailyData && totalForDate > 0) {
                    return (dailyData.activePrincipalUSD / totalForDate) * 100;
                } else {
                    return 0;
                }
            });

            return {
                name: protocol,
                type: 'line',
                stack: 'Total',
                smooth: true, // Add smooth bezier curves
                smoothMonotone: 'x', // Ensure smooth curves even with sparse data
                areaStyle: {
                    color: {
                        type: 'linear',
                        x: 0,
                        y: 0,
                        x2: 0,
                        y2: 1,
                        colorStops: [
                            { offset: 0, color: getProtocolColor(protocol) },
                            { offset: 1, color: getProtocolColor(protocol) + '00' }
                        ]
                    }
                },
                lineStyle: {
                    width: 0.5
                },
                showSymbol: false,
                emphasis: { 
                    focus: 'series',
                    areaStyle: {
                        opacity: 1
                    }
                },
                itemStyle: { 
                    color: getProtocolColor(protocol)
                },
                data: data
            };
        });

        // Calculate averages and format data
        const processedData = this.protocols.map(protocol => {
            const stats = protocolStats[protocol];
            const avgAPR = stats.totalLoans > 0 ? stats.aprSum / stats.totalLoans : 0;

            return {
                protocol: protocol,
                totalLoans: stats.totalLoans,
                totalRepaymentUSD: stats.totalRepaymentUSD,
                totalPrincipalUSD: stats.totalPrincipalUSD,
                totalInterestUSD: stats.totalInterestUSD,
                avgAPR: avgAPR,
                uniqueLenders: stats.uniqueLenders.size,
                uniqueBorrowers: stats.uniqueBorrowers.size,
                uniqueContracts: stats.contracts.size,
                currencies: Array.from(stats.currencies),
                dailyData: stats.dailyData
            };
        });

        return {
            protocols: processedData,
            timeSeries: timeSeries,
            dateRange: sortedDates
        };
    }

    // Helper function to get days between two dates
    getDaysBetween(startDate, endDate) {
        const timeDiff = endDate.getTime() - startDate.getTime();
        const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));
        return Math.max(1, daysDiff); // Minimum 1 day
    }

    getChartData(data, viewMode = 'percentage', timeRange = 30, dataset = 'lender') {
        // If data doesn't have the expected structure, reprocess it with the time range
        if (!data.timeSeries || !data.dateRange) {
            // This means we need to reprocess the raw data with the new time range
            if (this.rawData) {
                data = this.processData(this.rawData, timeRange, dataset);
            }
        }
        
        if (viewMode === 'percentage') {
            return {
                legend: this.protocols,
                series: data.timeSeries,
                xAxisData: data.dateRange
            };
        } else {
            // For USD view, show active principal amounts (not percentages)
            const usdTimeSeries = this.protocols.map(protocol => {
                const protocolData = data.protocols.find(p => p.protocol === protocol);
                const usdData = data.dateRange.map(date => {
                    const dailyData = protocolData.dailyData[date];
                    return dailyData ? dailyData.activePrincipalUSD : 0;
                });

                return {
                    name: protocol,
                    type: 'line',
                    stack: 'Total',
                    areaStyle: {
                        color: {
                            type: 'linear',
                            x: 0,
                            y: 0,
                            x2: 0,
                            y2: 1,
                            colorStops: [
                                { offset: 0, color: getProtocolColor(protocol) },
                                { offset: 1, color: getProtocolColor(protocol) + '00' }
                            ]
                        }
                    },
                    lineStyle: {
                        width: 0.5
                    },
                    showSymbol: false,
                    emphasis: { 
                        focus: 'series',
                        areaStyle: {
                            opacity: 1
                        }
                    },
                    itemStyle: { 
                        color: getProtocolColor(protocol)
                    },
                    data: usdData
                };
            });

            return {
                legend: this.protocols,
                series: usdTimeSeries,
                xAxisData: data.dateRange
            };
        }
    }

    getProtocolStats(data, protocolName) {
        return data.protocols.find(p => p.protocol === protocolName) || null;
    }
} 