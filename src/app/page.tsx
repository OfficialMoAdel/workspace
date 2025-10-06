'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line, ComposedChart, Area, AreaChart, LabelList
} from 'recharts';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { TrendingUp, DollarSign, Zap, Users, Search, Download, Filter, Sun, Moon } from 'lucide-react';
import { useTheme } from 'next-themes';

interface SheetData {
  execution_id: string;
  timestamp: string;
  workflow_id: string;
  workflow_name: string;
  llm_model: string;
  input_tokens: number;
  completion_tokens: number;
  input_price: number;
  output_price: number;
  input_cost: number;
  output_cost: number;
  total_cost: number;
  user_id: string;
}

export default function Dashboard() {
  const [data, setData] = useState<SheetData[]>([]);
  const [filteredData, setFilteredData] = useState<SheetData[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedWorkflow, setSelectedWorkflow] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const entriesPerPage = 10;
  const { theme, setTheme } = useTheme();

  const fetchData = async () => {
    try {
      console.log('Fetching data from API...');
      const response = await fetch('/api/google-sheets');
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      console.log('API response:', result);
      
      if (result.data && Array.isArray(result.data)) {
        setData(result.data);
        setFilteredData(result.data);
        setLastUpdated(new Date());
        console.log('Data updated successfully, rows:', result.data.length);
        
        // Show message if using sample data
        if (result.message) {
          console.log('Server message:', result.message);
        }
        
        if (result.error) {
          console.warn('Server error:', result.error);
        }
      } else {
        console.error('Invalid data format:', result);
        throw new Error('Invalid data format received from API');
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      // You could add a toast notification here
      alert('Error loading data. Please check the console for details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    
    // Set up auto-refresh every 15 minutes
    const interval = setInterval(fetchData, 15 * 60 * 1000);
    
    return () => clearInterval(interval);
  }, []);

  // Filter data based on search term and selected workflow
  useEffect(() => {
    let filtered = data;
    
    if (searchTerm) {
      filtered = filtered.filter(item => 
        item.workflow_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.llm_model.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.user_id.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    if (selectedWorkflow !== 'all') {
      filtered = filtered.filter(item => item.workflow_name === selectedWorkflow);
    }
    
    setFilteredData(filtered);
    setCurrentPage(1); // Reset to first page when filtering
  }, [data, searchTerm, selectedWorkflow]);

  // Calculate aggregate metrics
  const totalTokens = data.reduce((sum, item) => sum + item.input_tokens + item.completion_tokens, 0);
  const totalCost = data.reduce((sum, item) => sum + item.total_cost, 0);
  const totalExecutions = data.length;
  
  // Group by model for pie chart
  const modelData = data.reduce((acc, item) => {
    const tokens = item.input_tokens + item.completion_tokens;
    if (acc[item.llm_model]) {
      acc[item.llm_model] += tokens;
    } else {
      acc[item.llm_model] = tokens;
    }
    return acc;
  }, {} as Record<string, number>);

  const modelChartData = Object.entries(modelData).map(([model, tokens]) => ({
    name: model,
    value: tokens,
    percentage: ((tokens / totalTokens) * 100).toFixed(1)
  }));

  // Group by workflow for workflow analysis
  const workflowData = data.reduce((acc, item) => {
    if (!acc[item.workflow_name]) {
      acc[item.workflow_name] = {
        name: item.workflow_name,
        tokens: 0,
        cost: 0,
        executions: 0
      };
    }
    acc[item.workflow_name].tokens += item.input_tokens + item.completion_tokens;
    acc[item.workflow_name].cost += item.total_cost;
    acc[item.workflow_name].executions += 1;
    return acc;
  }, {} as Record<string, any>);

  const workflowChartData = Object.values(workflowData).map((workflow: any) => ({
    name: workflow.name,
    tokens: workflow.tokens,
    cost: workflow.cost,
    executions: workflow.executions
  }));

  // Prepare time series data for line chart
  const timeSeriesData = data.map(item => ({
    date: new Date(item.timestamp).toLocaleDateString(),
    tokens: item.input_tokens + item.completion_tokens,
    cost: item.total_cost,
    workflow: item.workflow_name
  })).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  // Colors for charts - using the exact colors from the image
  const COLORS = [
    '#9c87f5', // Light purple
    '#b05730', // Orange-brown
    '#2f2b48', // Dark blue-purple
    '#1a1915', // Very dark brown
    '#b4552d', // Orange-red
    '#d97757', // Light orange
  ];

  // Chart configurations for shadcn/ui charts
  const barChartConfig = {
    tokens: {
      label: "Tokens",
      color: "#9c87f5",
    },
    cost: {
      label: "Cost ($)",
      color: "#b05730",
    },
  } satisfies ChartConfig;

  const lineChartConfig = {
    tokens: {
      label: "Tokens",
      color: "#9c87f5",
    },
  } satisfies ChartConfig;

  const workflowBarChartConfig = {
    tokens: {
      label: "Tokens",
      color: "#9c87f5",
    },
  } satisfies ChartConfig;

  // Custom tooltip styles with proper theme colors
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-background border border-border rounded-lg p-3 shadow-lg">
          <p className="font-medium text-sm text-foreground">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} className="text-sm" style={{ color: entry.color }}>
              {entry.name}: {typeof entry.value === 'number' ? entry.value.toLocaleString() : entry.value}
              {entry.name === 'Cost ($)' ? '' : ' tokens'}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  // Pagination
  const totalPages = Math.ceil(filteredData.length / entriesPerPage);
  const paginatedData = filteredData.slice(
    (currentPage - 1) * entriesPerPage,
    currentPage * entriesPerPage
  );

  // Get unique workflows for filter dropdown
  const uniqueWorkflows = Array.from(new Set(data.map(item => item.workflow_name)));

  // Export to CSV function
  const exportToCSV = () => {
    const headers = Object.keys(data[0] || {}).join(',');
    const csvContent = [
      headers,
      ...data.map(row => Object.values(row).join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', 'token_data.csv');
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-4 text-lg">Loading dashboard data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Token Analytics Dashboard</h1>
          <p className="text-muted-foreground">
            Real-time token usage and cost analysis from Google Sheets
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Badge variant="outline">
            Last updated: {lastUpdated.toLocaleTimeString()}
          </Badge>
          <Badge variant="secondary">Auto-refresh: 15min</Badge>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            className="ml-2"
          >
            {theme === 'light' ? (
              <Moon className="h-4 w-4" />
            ) : (
              <Sun className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>

      {/* Data Source Notice */}
      <Card className="bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800">
        <CardContent className="p-4">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
            <p className="text-sm text-blue-800 dark:text-blue-200">
              <strong>Data Source:</strong> Currently displaying sample data. 
              To connect to your Google Sheet, make sure it's shared with "Anyone with the link" and set to "Viewer" access.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="border-l-4 border-l-primary">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Tokens</CardTitle>
            <Zap className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{totalTokens.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              Input + Completion tokens
            </p>
          </CardContent>
        </Card>
        
        <Card className="border-l-4 border-l-primary">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Cost</CardTitle>
            <DollarSign className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">${totalCost.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">
              Total expenditure
            </p>
          </CardContent>
        </Card>
        
        <Card className="border-l-4 border-l-primary">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Executions</CardTitle>
            <TrendingUp className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{totalExecutions}</div>
            <p className="text-xs text-muted-foreground">
              Total workflow runs
            </p>
          </CardContent>
        </Card>
        
        <Card className="border-l-4 border-l-primary">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Models</CardTitle>
            <Users className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{Object.keys(modelData).length}</div>
            <p className="text-xs text-muted-foreground">
              LLM models used
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Overview</TabsTrigger>
          <TabsTrigger value="models" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Model Analysis</TabsTrigger>
          <TabsTrigger value="workflows" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Workflow Analysis</TabsTrigger>
          <TabsTrigger value="data" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Detailed Data</TabsTrigger>
        </TabsList>
        
        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Token Distribution by Model</CardTitle>
                <CardDescription>Percentage of tokens used by each LLM model</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={modelChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      dataKey="value"
                      onMouseEnter={(_, index) => {
                        const event = window.event as MouseEvent;
                        const element = event.target as SVGElement;
                        element.style.filter = 'brightness(1.1)';
                        element.style.transform = 'scale(1.05)';
                        element.style.transition = 'all 0.2s ease';
                      }}
                      onMouseLeave={(_, index) => {
                        const event = window.event as MouseEvent;
                        const element = event.target as SVGElement;
                        element.style.filter = 'brightness(1)';
                        element.style.transform = 'scale(1)';
                      }}
                    >
                      {modelChartData.map((entry, index) => (
                        <Cell 
                          key={`cell-${index}`} 
                          fill={COLORS[index % COLORS.length]}
                          stroke="#ffffff"
                          strokeWidth={2}
                        />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                    {/* Center text */}
                    <text
                      x="50%"
                      y="50%"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      className="text-xl font-bold"
                      fill="#1a1915"
                    >
                      {totalTokens.toLocaleString()}
                    </text>
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Cost vs Tokens</CardTitle>
                <CardDescription>Relationship between token usage and cost</CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer config={barChartConfig} className="h-[300px]">
                  <BarChart data={timeSeriesData.slice(-10)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis 
                      dataKey="date" 
                      stroke="hsl(var(--muted-foreground))"
                      tick={{ fill: 'hsl(var(--foreground))', fontSize: 12 }}
                    />
                    <YAxis 
                      stroke="hsl(var(--muted-foreground))"
                      tick={{ fill: 'hsl(var(--foreground))', fontSize: 12 }}
                    />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar 
                      dataKey="tokens" 
                      fill="var(--color-tokens)"
                      name="Tokens"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar 
                      dataKey="cost" 
                      fill="var(--color-cost)"
                      name="Cost ($)"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ChartContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        
        <TabsContent value="models" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Model Usage Breakdown</CardTitle>
              <CardDescription>Detailed token usage by LLM model</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {modelChartData.map((model, index) => (
                  <div key={model.name} className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <div 
                        className="w-4 h-4 rounded-full" 
                        style={{ backgroundColor: COLORS[index % COLORS.length] }}
                      />
                      <span className="font-medium">{model.name}</span>
                    </div>
                    <div className="text-right">
                      <div className="font-bold">{model.value.toLocaleString()} tokens</div>
                      <div className="text-sm text-muted-foreground">{model.percentage}%</div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="workflows" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Workflow Token Usage Over Time</CardTitle>
              <CardDescription>Token usage trends over time period</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer config={lineChartConfig} className="h-[300px]">
                <LineChart data={timeSeriesData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis 
                    dataKey="date" 
                    stroke="hsl(var(--muted-foreground))"
                    tick={{ fill: 'hsl(var(--foreground))', fontSize: 12 }}
                  />
                  <YAxis 
                    stroke="hsl(var(--muted-foreground))"
                    tick={{ fill: 'hsl(var(--foreground))', fontSize: 12 }}
                  />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Line 
                    type="monotone" 
                    dataKey="tokens" 
                    stroke="var(--color-tokens)" 
                    strokeWidth={3} 
                    name="Tokens"
                    dot={{ fill: 'var(--color-tokens)', strokeWidth: 2, r: 4 }}
                    activeDot={{ r: 6, fill: 'var(--color-tokens)' }}
                  />
                </LineChart>
              </ChartContainer>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Workflow Token Usage Over Time</CardTitle>
              <CardDescription>Comparison of token usage across workflows</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer config={workflowBarChartConfig} className="h-[400px]">
                <BarChart
                  accessibilityLayer
                  data={workflowChartData}
                  layout="vertical"
                  margin={{
                    right: 16,
                  }}
                >
                  <CartesianGrid horizontal={false} />
                  <YAxis
                    dataKey="name"
                    type="category"
                    tickLine={false}
                    tickMargin={10}
                    axisLine={false}
                    tickFormatter={(value) => value.length > 10 ? value.slice(0, 10) + '...' : value}
                    hide
                  />
                  <XAxis dataKey="tokens" type="number" hide />
                  <ChartTooltip
                    cursor={false}
                    content={<ChartTooltipContent indicator="line" />}
                  />
                  <Bar
                    dataKey="tokens"
                    layout="vertical"
                    fill="var(--color-tokens)"
                    radius={4}
                  >
                    <LabelList
                      dataKey="name"
                      position="insideLeft"
                      offset={8}
                      className="fill-background"
                      fontSize={12}
                    />
                    <LabelList
                      dataKey="tokens"
                      position="right"
                      offset={8}
                      className="fill-foreground"
                      fontSize={12}
                    />
                  </Bar>
                </BarChart>
              </ChartContainer>
            </CardContent>
            <CardFooter className="flex-col items-start gap-2 text-sm">
              <div className="flex gap-2 leading-none font-medium">
                Trending up by 5.2% this month <TrendingUp className="h-4 w-4" />
              </div>
              <div className="text-muted-foreground leading-none">
                Showing total tokens for the last 6 months
              </div>
            </CardFooter>
          </Card>
        </TabsContent>
        
        <TabsContent value="data" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Detailed Data</CardTitle>
                  <CardDescription>Detailed execution records from Google Sheets</CardDescription>
                </div>
                <Button onClick={exportToCSV} variant="outline" size="sm" className="border-primary/20 hover:bg-primary hover:text-primary-foreground">
                  <Download className="h-4 w-4 mr-2" />
                  Export CSV
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Search and Filter */}
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search workflows, models, or users..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 border-primary/20 focus:border-primary"
                    />
                  </div>
                </div>
                <div className="w-full sm:w-48">
                  <Select value={selectedWorkflow} onValueChange={setSelectedWorkflow}>
                    <SelectTrigger className="border-primary/20 focus:border-primary">
                      <SelectValue placeholder="Select workflow" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Workflows</SelectItem>
                      {uniqueWorkflows.map((workflow) => (
                        <SelectItem key={workflow} value={workflow}>
                          {workflow}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              {/* Data Table */}
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Timestamp</TableHead>
                      <TableHead>Workflow</TableHead>
                      <TableHead>Model</TableHead>
                      <TableHead>Input Tokens</TableHead>
                      <TableHead>Completion Tokens</TableHead>
                      <TableHead>Total Cost</TableHead>
                      <TableHead>User ID</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedData.map((item, index) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">
                          {new Date(item.timestamp).toLocaleString()}
                        </TableCell>
                        <TableCell>{item.workflow_name}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{item.llm_model}</Badge>
                        </TableCell>
                        <TableCell>{item.input_tokens.toLocaleString()}</TableCell>
                        <TableCell>{item.completion_tokens.toLocaleString()}</TableCell>
                        <TableCell>${item.total_cost.toFixed(4)}</TableCell>
                        <TableCell>{item.user_id}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              
              {/* Pagination */}
              <div className="flex items-center justify-between">
                <div className="text-sm text-muted-foreground">
                  Showing {((currentPage - 1) * entriesPerPage) + 1} to {Math.min(currentPage * entriesPerPage, filteredData.length)} of {filteredData.length} entries
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                    className="border-primary/20 hover:bg-primary hover:text-primary-foreground"
                  >
                    Previous
                  </Button>
                  <span className="text-sm">
                    Page {currentPage} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                    disabled={currentPage === totalPages}
                    className="border-primary/20 hover:bg-primary hover:text-primary-foreground"
                  >
                    Next
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}