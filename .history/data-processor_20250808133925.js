// Data processing for Protocol Share chart
import { getProtocolFromContract, getProtocolColor } from './protocol-mapping.js';
import { convertToUSD, getCurrencyFromContract } from './currency-mapping.js';

export class LoanDataProcessor {
    constructor() {
        this.protocols = ['Gondi', 'NFTfi', 'Blend']; // Removed X2Y2 and Metastreet since they have no data
        this.ethPriceUSD = 2000; // Default ETH price, could be fetched dynamically
        this.rawData = null; // Store raw data in memory instead of localStorage
    }

    async loadData(timeRange = 30) {
        try {
            // Only fetch data if we don't have it in memory
            if (!this.rawData) {
                const response = await fetch('./prod.market-loans.json');
                this.rawData = await response.json();
            }
            
            return this.processData(this.rawData, timeRange);
        } catch (error) {
            console.error('Error loading data:', error);
            return null;
        }
    }

    processData(loans, timeRange = 30) {
        const timeSeriesData = this.createTimeSeriesData(loans, timeRange);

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

    createTimeSeriesData(loans, timeRange = 30) {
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
        const now = new Date();
        let startDate;
        
        if (timeRange === 'all') {
            startDate = new Date(0); // Beginning of time
        } else {
            const days = parseInt(timeRange);
            startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - days);
        }
        
        console.log('Filtering data from:', startDate.toISOString().split('T')[0], 'to present');

        // Process each loan
        loans.forEach(loan => {
            const protocol = getProtocolFromContract(loan.contract);
            if (this.protocols.includes(protocol)) {
                const loanStartDate = this.parseDate(loan.startedAt);
                const repaidDate = this.parseDate(loan.repaidAt);
                
                if (loanStartDate && repaidDate && repaidDate >= startDate) { // Only include loans that ended within the time range
                    const stats = protocolStats[protocol];
                    stats.totalLoans++;

                    // Convert all amounts to USD
                    const repaymentUSD = this.parseRepaymentValueUSD(loan.repayment, loan.currency);
                    const principalUSD = convertToUSD(parseFloat(loan.principal), loan.currency, this.ethPriceUSD);
                    const interestUSD = convertToUSD(parseFloat(loan.interest), loan.currency, this.ethPriceUSD);

                    stats.totalRepaymentUSD += repaymentUSD;
                    stats.totalPrincipalUSD += principalUSD;
                    stats.totalInterestUSD += interestUSD;
                    stats.aprSum += loan.apr;
                    stats.uniqueLenders.add(loan.lender);
                    stats.uniqueBorrowers.add(loan.borrower);
                    stats.contracts.add(loan.contract);
                    stats.currencies.add(loan.currency);

                    // Spread the loan amount across its entire duration, but only for the portion within the time range
                    const loanDuration = this.getDaysBetween(loanStartDate, repaidDate);
                    const dailyAmount = repaymentUSD / loanDuration; // Distribute evenly across days

                    // Calculate the effective start and end dates for this loan within the time range
                    const effectiveStartDate = new Date(Math.max(loanStartDate.getTime(), startDate.getTime()));
                    const effectiveEndDate = new Date(Math.min(repaidDate.getTime(), now.getTime()));
                    
                    // Only process if there's an overlap with the time range
                    if (effectiveStartDate <= effectiveEndDate) {
                        // Add the daily amount to each day the loan was active within the time range
                        let currentDate = new Date(effectiveStartDate);
                        while (currentDate <= effectiveEndDate) {
                            const dateKey = this.formatDate(currentDate);
                            allDates.add(dateKey);

                            if (!stats.dailyData[dateKey]) {
                                stats.dailyData[dateKey] = {
                                    loans: 0,
                                    repaymentUSD: 0,
                                    principalUSD: 0,
                                    interestUSD: 0
                                };
                            }
                            
                            // Only count this loan once per day, but add the daily amount
                            if (currentDate.getTime() === effectiveStartDate.getTime()) {
                                stats.dailyData[dateKey].loans++;
                            }
                            stats.dailyData[dateKey].repaymentUSD += dailyAmount;
                            stats.dailyData[dateKey].principalUSD += principalUSD / loanDuration;
                            stats.dailyData[dateKey].interestUSD += interestUSD / loanDuration;

                            // Move to next day
                            currentDate.setDate(currentDate.getDate() + 1);
                        }
                    }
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

        // Create time series data for chart
        const timeSeries = this.protocols.map(protocol => {
            const protocolData = processedData.find(p => p.protocol === protocol);
            const data = sortedDates.map(date => {
                const dailyData = protocolData.dailyData[date] || { repaymentUSD: 0 };
                return dailyData.repaymentUSD;
            });

            return {
                name: protocol,
                type: 'line',
                stack: 'Total',
                areaStyle: {
                    opacity: 0.8
                },
                lineStyle: {
                    width: 0
                },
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

        // Normalize data to percentages
        const normalizedTimeSeries = this.normalizeToPercentages(timeSeries, sortedDates);

        return {
            protocols: processedData,
            timeSeries: normalizedTimeSeries,
            dateRange: sortedDates
        };
    }

    // Normalize data to percentages (0-100%)
    normalizeToPercentages(timeSeries, dates) {
        const normalizedSeries = [];
        
        // For each date, calculate the total and convert to percentages
        dates.forEach((date, dateIndex) => {
            const totalForDate = timeSeries.reduce((sum, series) => {
                return sum + (series.data[dateIndex] || 0);
            }, 0);
            
            // If there's data for this date, normalize to percentages
            if (totalForDate > 0) {
                timeSeries.forEach((series, seriesIndex) => {
                    if (!normalizedSeries[seriesIndex]) {
                        normalizedSeries[seriesIndex] = {
                            ...series,
                            data: []
                        };
                    }
                    const percentage = (series.data[dateIndex] || 0) / totalForDate * 100;
                    normalizedSeries[seriesIndex].data.push(percentage);
                });
            } else {
                // If no data for this date, all protocols get 0%
                timeSeries.forEach((series, seriesIndex) => {
                    if (!normalizedSeries[seriesIndex]) {
                        normalizedSeries[seriesIndex] = {
                            ...series,
                            data: []
                        };
                    }
                    normalizedSeries[seriesIndex].data.push(0);
                });
            }
        });
        
        return normalizedSeries;
    }

    // Helper function to get days between two dates
    getDaysBetween(startDate, endDate) {
        const timeDiff = endDate.getTime() - startDate.getTime();
        const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));
        return Math.max(1, daysDiff); // Minimum 1 day
    }

    getChartData(data, viewMode = 'percentage', timeRange = 30) {
        // If data doesn't have the expected structure, reprocess it with the time range
        if (!data.timeSeries || !data.dateRange) {
            // This means we need to reprocess the raw data with the new time range
            if (this.rawData) {
                data = this.processData(this.rawData, timeRange);
            }
        }
        
        if (viewMode === 'percentage') {
            return {
                legend: this.protocols,
                series: data.timeSeries,
                xAxisData: data.dateRange
            };
        } else {
            // For USD view, use the raw time series data before normalization
            const rawTimeSeries = this.protocols.map(protocol => {
                const protocolData = data.protocols.find(p => p.protocol === protocol);
                const rawData = data.dateRange.map(date => {
                    const dailyData = protocolData.dailyData[date] || { repaymentUSD: 0 };
                    return dailyData.repaymentUSD;
                });

                return {
                    name: protocol,
                    type: 'line',
                    stack: 'Total',
                    areaStyle: {
                        opacity: 0.8
                    },
                    lineStyle: {
                        width: 0
                    },
                    emphasis: { 
                        focus: 'series',
                        areaStyle: {
                            opacity: 1
                        }
                    },
                    itemStyle: { 
                        color: getProtocolColor(protocol)
                    },
                    data: rawData
                };
            });

            return {
                legend: this.protocols,
                series: rawTimeSeries,
                xAxisData: data.dateRange
            };
        }
    }

    getProtocolStats(data, protocolName) {
        return data.protocols.find(p => p.protocol === protocolName) || null;
    }
} 