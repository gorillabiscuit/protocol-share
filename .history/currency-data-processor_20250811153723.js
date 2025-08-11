import { getCurrencyFromContract, convertToUSD } from './currency-mapping.js';

export class CurrencyDataProcessor {
    constructor() {
        // Define the currencies we want to track
        this.currencies = ['WETH', 'USDC', 'DAI'];
        this.ethPriceUSD = 2000; // Hardcoded for now
        
        // Top lender and borrower wallets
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
        
        this.rawData = null;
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
            currencies: timeSeriesData.currencies,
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
        const currencyStats = {};
        const allDates = new Set();

        // Initialize stats for each currency
        this.currencies.forEach(currency => {
            currencyStats[currency] = {
                totalLoans: 0,
                totalRepaymentUSD: 0,
                totalPrincipalUSD: 0,
                totalInterestUSD: 0,
                avgAPR: 0,
                aprSum: 0,
                uniqueLenders: new Set(),
                uniqueBorrowers: new Set(),
                contracts: new Set(),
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

        // Process each loan and expand it into its active days
        filteredLoans.forEach(loan => {
            const currency = getCurrencyFromContract(loan.currency);
            if (currency && this.currencies.includes(currency.symbol)) {
                const loanStartDate = this.parseDate(loan.startedAt);
                const loanEndDate = this.parseDate(loan.repaidAt) || this.parseDate(loan.endsAt);
                
                if (loanStartDate && loanEndDate) {
                    const stats = currencyStats[currency.symbol];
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

                    // Mark this loan as active for every day in its duration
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
                        stats.dailyData[dateKey].activePrincipalUSD += principalUSD;
                        stats.dailyData[dateKey].principalUSD += principalUSD;
                        stats.dailyData[dateKey].repaymentUSD += repaymentUSD;
                        stats.dailyData[dateKey].interestUSD += interestUSD;
                        stats.dailyData[dateKey].loans++; // Count loan as active on this day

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

        // Calculate daily totals and percentages
        const dailyTotals = {};
        sortedDates.forEach(date => {
            dailyTotals[date] = 0;
            this.currencies.forEach(currency => {
                if (currencyStats[currency].dailyData[date]) {
                    dailyTotals[date] += currencyStats[currency].dailyData[date].activePrincipalUSD;
                }
            });
        });

        // Create time series data for each currency
        const timeSeries = this.currencies.map(currency => {
            const data = sortedDates.map(date => {
                const dailyData = currencyStats[currency].dailyData[date];
                if (dailyData && dailyData.activePrincipalUSD > 0) {
                    const total = dailyTotals[date];
                    return total > 0 ? (dailyData.activePrincipalUSD / total) * 100 : 0;
                }
                return 0;
            });

            return {
                name: currency,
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
                            { offset: 0, color: this.getCurrencyColor(currency) },
                            { offset: 1, color: this.getCurrencyColor(currency) + '00' }
                        ]
                    }
                },
                emphasis: { focus: 'series' },
                itemStyle: { color: this.getCurrencyColor(currency) },
                showSymbol: false,
                data: data
            };
        });

        // Calculate final stats
        this.currencies.forEach(currency => {
            const stats = currencyStats[currency];
            if (stats.totalLoans > 0) {
                stats.avgAPR = stats.aprSum / stats.totalLoans;
            }
        });

        return {
            currencies: Object.entries(currencyStats).map(([currencyName, stats]) => ({
                name: currencyName,
                ...stats
            })),
            timeSeries: timeSeries,
            dateRange: {
                start: sortedDates[0],
                end: sortedDates[sortedDates.length - 1],
                dates: sortedDates
            }
        };
    }

    getCurrencyColor(currency) {
        const colors = {
            'WETH': '#CB2B83',      // Pink/Magenta
            'USDC': '#4884BC',      // Blue
            'DAI': '#FFD666'        // Golden Yellow
        };
        return colors[currency] || '#99C1F2'; // Light Blue as fallback
    }

    getDaysBetween(startDate, endDate) {
        const oneDay = 24 * 60 * 60 * 1000;
        return Math.round(Math.abs((endDate - startDate) / oneDay));
    }

    getChartData(data, viewMode = 'percentage', timeRange = 30, dataset = 'lender') {
        if (!data || !data.currencies) return null;

        const xAxisData = data.dateRange.dates;
        const legend = data.currencies.map(currency => currency.name);

        let series;
        if (viewMode === 'percentage') {
            // Use the time series data (already percentage-based)
            series = data.timeSeries.map(series => ({
                ...series,
                smooth: true,
                smoothMonotone: 'x',
                areaStyle: {
                    color: {
                        type: 'linear',
                        x: 0,
                        y: 0,
                        x2: 0,
                        y2: 1,
                        colorStops: [
                            { offset: 0, color: this.getCurrencyColor(series.name) },
                            { offset: 1, color: this.getCurrencyColor(series.name) + '00' }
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
                }
            }));
        } else {
            // For USD view, recalculate the active principal amounts
            series = this.currencies.map(currency => {
                const currencyData = data.currencies.find(c => c.name === currency);
                if (!currencyData) return null;

                const seriesData = xAxisData.map(date => {
                    const dailyData = currencyData.dailyData[date];
                    return dailyData ? dailyData.activePrincipalUSD : 0;
                });

                return {
                    name: currency,
                    type: 'line',
                    stack: 'Total',
                    emphasis: { focus: 'series' },
                    itemStyle: { color: this.getCurrencyColor(currency) },
                    smooth: true,
                    smoothMonotone: 'x',
                    areaStyle: {
                        color: {
                            type: 'linear',
                            x: 0,
                            y: 0,
                            x2: 0,
                            y2: 1,
                            colorStops: [
                                { offset: 0, color: this.getCurrencyColor(currency) },
                                { offset: 1, color: this.getCurrencyColor(currency) + '00' }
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
                    data: seriesData
                };
            }).filter(Boolean);
        }

        return {
            xAxisData: xAxisData,
            legend: legend,
            series: series
        };
    }

    getCurrencyStats(data, currencyName) {
        if (!data || !data.currencies) return null;
        return data.currencies.find(currency => currency.name === currencyName);
    }
}
