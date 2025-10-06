import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    // Try multiple methods to fetch Google Sheets data
    
    // Method 1: Direct CSV export (preferred - no API key needed)
    const csvData = await tryCSVExport();
    if (csvData.length > 0) {
      return NextResponse.json({ 
        data: csvData,
        message: `Successfully loaded ${csvData.length} rows from Google Sheet (CSV export)`
      });
    }
    
    // Method 2: Try with public API key (if available)
    const apiKey = process.env.GOOGLE_API_KEY;
    if (apiKey && apiKey !== 'your_google_api_key_here') {
      console.log('Attempting with API key...');
      const apiData = await tryWithAPIKey(apiKey);
      if (apiData.length > 0) {
        return NextResponse.json({ 
          data: apiData,
          message: `Successfully loaded ${apiData.length} rows from Google Sheet (API key)`
        });
      }
    }
    
    // Method 3: Fallback to sample data
    console.warn('All methods failed, using sample data');
    const sampleData = generateSampleData();
    return NextResponse.json({ 
      data: sampleData,
      message: 'Using sample data - could not fetch from Google Sheet'
    });
    
  } catch (error) {
    console.error('Error fetching Google Sheets data:', error);
    const sampleData = generateSampleData();
    return NextResponse.json({ 
      data: sampleData,
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    });
  }
}

async function tryWithAPIKey(apiKey: string) {
  try {
    // Using a public Google Sheets API key for demonstration
    // This is a general approach - you'll need your own API key
    const sheetId = '1Mzb4S2hI4nWQn8I7ysU4E-C6V8Uz2zF1R2j2bWe0F0k';
    const apiUrl = `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/Sheet1!A1:Z1000?key=${apiKey}`;
    
    console.log('Attempting API fetch from:', apiUrl);
    
    const response = await fetch(apiUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; Dashboard-App/1.0)',
        'Accept': 'application/json',
      },
    });
    
    if (!response.ok) {
      console.error('API fetch failed:', response.status, response.statusText);
      return [];
    }
    
    const apiData = await response.json();
    console.log('API response:', apiData);
    
    if (apiData.values && Array.isArray(apiData.values) && apiData.values.length > 1) {
      const headers = apiData.values[0];
      const rows = apiData.values.slice(1);
      
      const data = rows.map(row => {
        const obj: any = {};
        headers.forEach((header: string, index: number) => {
          const cleanHeader = header.toLowerCase().replace(/\s+/g, '_');
          const value = row[index] || '';
          
          // Convert numeric fields
          if (cleanHeader.includes('tokens') || cleanHeader.includes('cost') || cleanHeader.includes('price')) {
            obj[cleanHeader] = parseFloat(value) || 0;
          } else {
            obj[cleanHeader] = value;
          }
        });
        return obj;
      });
      
      console.log('Parsed API data rows:', data.length);
      return data;
    }
    
    return [];
  } catch (error) {
    console.error('API method failed:', error);
    return [];
  }
}

async function tryCSVExport() {
  try {
    const sheetId = '1Mzb4S2hI4nWQn8I7ysU4E-C6V8Uz2zF1R2j2bWe0F0k';
    
    // Try different CSV export URLs
    const urls = [
      `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv`,
      `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv`,
      `https://docs.google.com/spreadsheets/d/${sheetId}/pub?output=csv`
    ];
    
    for (const csvUrl of urls) {
      console.log('Attempting CSV export from:', csvUrl);
      
      try {
        const response = await fetch(csvUrl, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; Dashboard-App/1.0)',
            'Accept': 'text/csv,*/*',
          },
        });
        
        if (!response.ok) {
          console.error(`CSV export failed for ${csvUrl}:`, response.status, response.statusText);
          continue;
        }
        
        const csvText = await response.text();
        console.log('CSV response length:', csvText.length);
        
        if (csvText.length === 0) {
          console.warn('Empty CSV response');
          continue;
        }
        
        // Check if it's actually CSV data or an error page
        if (csvText.includes('<!DOCTYPE html>') || csvText.includes('<html') || csvText.includes('Sign in')) {
          console.warn('Received HTML/login page instead of CSV');
          continue;
        }
        
        console.log('CSV preview:', csvText.substring(0, 100));
        
        const data = parseCSV(csvText);
        console.log('Parsed data rows:', data.length);
        
        if (data.length > 0) {
          return data;
        }
      } catch (urlError) {
        console.error(`Failed to fetch from ${csvUrl}:`, urlError);
        continue;
      }
    }
    
    return [];
  } catch (error) {
    console.error('CSV export method failed:', error);
    return [];
  }
}

// Parse CSV data and convert to array of objects
function parseCSV(csvText: string) {
  const lines = csvText.split('\n').filter(line => line.trim());
  if (lines.length < 2) return [];
  
  // Clean headers - remove quotes and extra spaces, handle special characters
  const headers = lines[0].split(',').map(h => 
    h.trim().replace(/"/g, '').toLowerCase().replace(/\s+/g, '_')
  );
  
  console.log('Parsed headers:', headers);
  
  const data = [];
  
  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
    if (values.length === headers.length) {
      const row: any = {};
      
      headers.forEach((header, index) => {
        const value = values[index];
        
        // Map various possible column names to standard names
        let standardHeader = header;
        
        // Handle execution_id variations
        if (header.includes('execution') && header.includes('id')) {
          standardHeader = 'execution_id';
        }
        // Handle timestamp variations
        else if (header.includes('time') || header.includes('date')) {
          standardHeader = 'timestamp';
        }
        // Handle workflow_id variations
        else if (header.includes('workflow') && header.includes('id')) {
          standardHeader = 'workflow_id';
        }
        // Handle workflow_name variations
        else if (header.includes('workflow') && (header.includes('name') || header.includes('title'))) {
          standardHeader = 'workflow_name';
        }
        // Handle llm_model variations
        else if (header.includes('model') || header.includes('llm')) {
          standardHeader = 'llm_model';
        }
        // Handle input_tokens variations
        else if (header.includes('input') && header.includes('token')) {
          standardHeader = 'input_tokens';
        }
        // Handle completion_tokens variations
        else if (header.includes('completion') && header.includes('token')) {
          standardHeader = 'completion_tokens';
        }
        // Handle input_price variations
        else if (header.includes('input') && header.includes('price')) {
          standardHeader = 'input_price';
        }
        // Handle output_price variations
        else if (header.includes('output') && header.includes('price')) {
          standardHeader = 'output_price';
        }
        // Handle input_cost variations
        else if (header.includes('input') && header.includes('cost')) {
          standardHeader = 'input_cost';
        }
        // Handle output_cost variations
        else if (header.includes('output') && header.includes('cost')) {
          standardHeader = 'output_cost';
        }
        // Handle total_cost variations
        else if (header.includes('total') && header.includes('cost')) {
          standardHeader = 'total_cost';
        }
        // Handle user_id variations
        else if (header.includes('user') && header.includes('id')) {
          standardHeader = 'user_id';
        }
        
        // Convert numeric fields
        if (standardHeader.includes('tokens') || standardHeader.includes('cost') || standardHeader.includes('price')) {
          row[standardHeader] = parseFloat(value) || 0;
        } else {
          row[standardHeader] = value;
        }
      });
      
      data.push(row);
    }
  }
  
  console.log('Parsed data sample:', data.slice(0, 2));
  return data;
}

// Generate sample data for demonstration
function generateSampleData() {
  const models = ['gpt-4-2024-08-06', 'gpt-3.5-turbo', 'claude-3-sonnet', 'gemini-pro'];
  const workflows = ['Content Generation', 'Code Review', 'Data Analysis', 'Customer Support'];
  const users = ['user_001', 'user_002', 'user_003'];
  
  const data = [];
  const now = new Date();
  
  for (let i = 0; i < 50; i++) {
    const timestamp = new Date(now.getTime() - Math.random() * 7 * 24 * 60 * 60 * 1000); // Random time in last week
    const inputTokens = Math.floor(Math.random() * 10000) + 1000;
    const completionTokens = Math.floor(Math.random() * 5000) + 500;
    const inputCost = (inputTokens * 0.00001).toFixed(6);
    const outputCost = (completionTokens * 0.00003).toFixed(6);
    const totalCost = (parseFloat(inputCost) + parseFloat(outputCost)).toFixed(6);
    
    data.push({
      execution_id: `exec_${String(i + 1).padStart(6, '0')}`,
      timestamp: timestamp.toISOString(),
      workflow_id: `workflow_${Math.floor(Math.random() * 4) + 1}`,
      workflow_name: workflows[Math.floor(Math.random() * workflows.length)],
      llm_model: models[Math.floor(Math.random() * models.length)],
      input_tokens: inputTokens,
      completion_tokens: completionTokens,
      input_price: 0.00001,
      output_price: 0.00003,
      input_cost: parseFloat(inputCost),
      output_cost: parseFloat(outputCost),
      total_cost: parseFloat(totalCost),
      user_id: users[Math.floor(Math.random() * users.length)]
    });
  }
  
  return data;
}