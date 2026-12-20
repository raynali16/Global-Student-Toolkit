const express = require('express');
const path = require('path');
const dotenv = require('dotenv');
const { createClient } = require('@supabase/supabase-js');

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json({ limit: '100kb' }));
app.use(express.static(path.join(__dirname, 'public')));

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY;

let supabase = null;

if (supabaseUrl && supabaseKey) {
    supabase = createClient(supabaseUrl, supabaseKey, {
        auth: {
            autoRefreshToken: false,
            persistSession: false,
            detectSessionInUrl: false
        }
    });
}

async function getExternalData(url) {
    const response = await fetch(url, {
        headers: {
            'User-Agent': 'GlobalStudentToolkit/1.0 (INST377 student project)'
        },
        signal: AbortSignal.timeout(15000)
    });

    if (!response.ok) {
        const responseText = await response.text();
        throw new Error('External provider returned ' + response.status + ': ' + responseText.slice(0, 200));
    }

    return await response.json();
}

function validCurrencyCode(code) {
    return typeof code === 'string' && /^[A-Za-z]{3}$/.test(code);
}

function dateDaysAgo(days) {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() - days);
    return date.toISOString().slice(0, 10);
}

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/about', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'about.html'));
});

app.get('/explore', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'explore.html'));
});

app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        supabaseConfigured: Boolean(supabase)
    });
});

app.get('/api/history', async (req, res) => {
    if (!supabase) {
        res.status(503).json({
            error: 'Supabase is not configured. Add SUPABASE_URL and SUPABASE_SECRET_KEY.'
        });
        return;
    }

    try {
        const { data, error } = await supabase
            .from('activity_history')
            .select('id, activity_type, description, details, created_at')
            .order('created_at', { ascending: false })
            .limit(20);

        if (error) {
            res.status(500).json({ error: error.message });
            return;
        }

        res.json(data);
    } catch (error) {
        console.error('History retrieval error:', error);
        res.status(500).json({ error: 'Could not retrieve activity history.' });
    }
});

app.post('/api/history', async (req, res) => {
    const activityType = req.body.activityType;
    const description = req.body.description;
    const details = req.body.details || {};

    if (!['currency', 'book', 'location'].includes(activityType)) {
        res.status(400).json({ error: 'activityType must be currency, book, or location.' });
        return;
    }

    if (typeof description !== 'string' || description.trim().length === 0 || description.length > 200) {
        res.status(400).json({ error: 'description must contain between 1 and 200 characters.' });
        return;
    }

    if (details === null || Array.isArray(details) || typeof details !== 'object') {
        res.status(400).json({ error: 'details must be a JSON object.' });
        return;
    }

    if (!supabase) {
        res.status(503).json({
            error: 'Supabase is not configured. Add SUPABASE_URL and SUPABASE_SECRET_KEY.'
        });
        return;
    }

    try {
        const { data, error } = await supabase
            .from('activity_history')
            .insert({
                activity_type: activityType,
                description: description.trim(),
                details: details
            })
            .select('id, activity_type, description, details, created_at')
            .single();

        if (error) {
            res.status(500).json({ error: error.message });
            return;
        }

        res.status(201).json(data);
    } catch (error) {
        console.error('History save error:', error);
        res.status(500).json({ error: 'Could not save activity.' });
    }
});

app.get('/api/external', async (req, res) => {
    const type = req.query.type;

    try {
        
        if (type === 'currencies') {

            res.json([
                {
                    code: "USD",
                    name: "United States Dollar",
                    test: "UPDATED INDEX.JS"
                }
            ]);

            return;
        }

        if (type === 'convert') {
            const from = String(req.query.from || '').toUpperCase();
            const to = String(req.query.to || '').toUpperCase();
            const amount = Number(req.query.amount);

            if (!validCurrencyCode(from) || !validCurrencyCode(to) || !Number.isFinite(amount) || amount <= 0) {
                res.status(400).json({ error: 'Provide valid three-letter currencies and an amount greater than zero.' });
                return;
            }

            if (from === to) {
                res.json({ base: from, quote: to, rate: 1, amount: amount, convertedAmount: Number(amount.toFixed(2)), date: new Date().toISOString().slice(0, 10) });
                return;
            }

            const data = await getExternalData('https://api.frankfurter.dev/v2/rate/' + from.toLowerCase() + '/' + to.toLowerCase());
            const convertedAmount = Number((amount * data.rate).toFixed(2));

            res.json({
                base: data.base || from,
                quote: data.quote || to,
                rate: data.rate,
                date: data.date,
                amount: amount,
                convertedAmount: convertedAmount
            });
            return;
        }

        if (type === 'trend') {
            const base = String(req.query.base || '').toUpperCase();
            const quote = String(req.query.quote || '').toUpperCase();
            const days = Number(req.query.days || 30);

            if (!validCurrencyCode(base) || !validCurrencyCode(quote) || ![30, 60, 90].includes(days)) {
                res.status(400).json({ error: 'Provide valid currencies and choose 30, 60, or 90 days.' });
                return;
            }

            if (base === quote) {
                res.json([{ date: new Date().toISOString().slice(0, 10), base: base, quote: quote, rate: 1 }]);
                return;
            }

            const startDate = dateDaysAgo(days);
            const endDate = new Date().toISOString().slice(0, 10);
            const query = new URLSearchParams({
                from: startDate,
                to: endDate,
                base: base,
                quotes: quote
            });

            const data = await getExternalData('https://api.frankfurter.dev/v2/rates?' + query.toString());
            res.json(data);
            return;
        }

        if (type === 'books') {
            const title = String(req.query.title || '').trim();

            if (title.length < 2 || title.length > 100) {
                res.status(400).json({ error: 'Enter a book title between 2 and 100 characters.' });
                return;
            }

            const query = new URLSearchParams({
                title: title,
                fields: 'key,title,author_name,first_publish_year,cover_i',
                limit: '10'
            });

            const data = await getExternalData('https://openlibrary.org/search.json?' + query.toString());
            res.json({ numFound: data.numFound, docs: data.docs || [] });
            return;
        }

        res.status(400).json({ error: 'Unknown external data type. Use currencies, convert, trend, or books.' });
    } catch (error) {
        console.error('External API error:', error);
        res.status(502).json({ error: 'The external data provider could not complete the request.', details: error.message });
    }
});

app.use((error, req, res, next) => {
    if (res.headersSent) {
        next(error);
        return;
    }

    console.error('Server error:', error);
    res.status(500).json({ error: 'An unexpected server error occurred.' });
});

if (require.main === module) {
    app.listen(port, () => {
        console.log('Global Student Toolkit is running on port ' + port);
    });
}

module.exports = app;
