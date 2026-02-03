import { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from 'recharts';
import { BarChart3, TrendingUp, ChevronLeft, ChevronRight } from 'lucide-react';
import { useApp } from '@/context/AppContext';

const chartConfig = {
  sales: {
    label: "Sales",
    color: "hsl(var(--primary))",
  },
};

export function SalesChart() {
  const { getMonthlySalesData } = useApp();
  const [chartType, setChartType] = useState<'bar' | 'line'>('bar');
  const monthsToShow = 6; // Show 6 months at a time
  
  // Get all monthly data
  const allMonthsData = getMonthlySalesData();
  
  // Set initial position to show the most recent months
  const [startMonthIndex, setStartMonthIndex] = useState(() => 
    Math.max(0, allMonthsData.length - monthsToShow)
  );
  
  // Get visible data based on scroll position
  const visibleData = useMemo(() => {
    return allMonthsData.slice(startMonthIndex, startMonthIndex + monthsToShow);
  }, [allMonthsData, startMonthIndex, monthsToShow]);

  const formatCurrency = (value: number) => {
    if (value >= 100000) {
      return `₹${(value / 100000).toFixed(1)}L`;
    } else if (value >= 1000) {
      return `₹${(value / 1000).toFixed(1)}K`;
    }
    return `₹${value.toLocaleString('en-IN')}`;
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="rounded-lg border bg-background p-2 shadow-sm">
          <div className="grid gap-2">
            <div className="flex flex-col">
              <span className="text-[0.70rem] uppercase text-muted-foreground">
                {label}
              </span>
              <span className="font-bold text-muted-foreground">
                Sales: {formatCurrency(data.sales)}
              </span>
              <span className="text-[0.70rem] text-muted-foreground">
                Bills: {data.billCount}
              </span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  const handleScrollLeft = () => {
    setStartMonthIndex(Math.max(0, startMonthIndex - 1));
  };

  const handleScrollRight = () => {
    setStartMonthIndex(Math.min(allMonthsData.length - monthsToShow, startMonthIndex + 1));
  };

  const canScrollLeft = startMonthIndex > 0;
  const canScrollRight = startMonthIndex < allMonthsData.length - monthsToShow;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <div>
          <CardTitle className="text-base font-medium">Monthly Sales</CardTitle>
          <CardDescription>
            Sales performance over time ({visibleData[0]?.month} - {visibleData[visibleData.length - 1]?.month})
          </CardDescription>
        </div>
        <div className="flex gap-2">
          <Button
            variant={chartType === 'bar' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setChartType('bar')}
          >
            <BarChart3 className="h-4 w-4" />
          </Button>
          <Button
            variant={chartType === 'line' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setChartType('line')}
          >
            <TrendingUp className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {visibleData.length > 0 ? (
          <>
            <ChartContainer config={chartConfig} className="h-[300px]">
              {chartType === 'bar' ? (
                <BarChart data={visibleData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="month" 
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis 
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={formatCurrency}
                  />
                  <ChartTooltip content={<CustomTooltip />} />
                  <Bar 
                    dataKey="sales" 
                    fill="var(--color-sales)" 
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              ) : (
                <LineChart data={visibleData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="month" 
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis 
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={formatCurrency}
                  />
                  <ChartTooltip content={<CustomTooltip />} />
                  <Line 
                    type="monotone" 
                    dataKey="sales" 
                    stroke="var(--color-sales)" 
                    strokeWidth={2}
                    dot={{ fill: "var(--color-sales)", strokeWidth: 2, r: 4 }}
                    activeDot={{ r: 6, stroke: "var(--color-sales)", strokeWidth: 2 }}
                  />
                </LineChart>
              )}
            </ChartContainer>
            
            {/* Month Navigation Scroller */}
            <div className="flex items-center justify-between mt-4 pt-4 border-t">
              <Button
                variant="outline"
                size="sm"
                onClick={handleScrollLeft}
                disabled={!canScrollLeft}
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                Previous
              </Button>
              
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span>
                  {allMonthsData.length > 0 
                    ? `Showing ${Math.min(monthsToShow, visibleData.length)} of ${allMonthsData.length} months`
                    : 'No data available'
                  }
                </span>
              </div>
              
              <Button
                variant="outline"
                size="sm"
                onClick={handleScrollRight}
                disabled={!canScrollRight}
              >
                Next
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </>
        ) : (
          <div className="h-[300px] flex items-center justify-center text-muted-foreground">
            <div className="text-center">
              <TrendingUp className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No sales data available</p>
              <p className="text-sm">Create some bills to see your sales chart</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}