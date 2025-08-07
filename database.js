// database.js
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const DB_SOURCE = "dados_paroquia.db"; // Nome do seu arquivo de banco de dados SQLite

let db = new sqlite3.Database(DB_SOURCE, sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE, (err) => {
    if (err) {
        console.error(`Erro ao conectar ou criar o banco de dados: ${err.message}`);
        // Tentar criar o diretório se não existir e depois o banco de dados
        if (err.code === 'SQLITE_CANTOPEN') {
            const dbDir = path.dirname(DB_SOURCE);
            if (!fs.existsSync(dbDir)) {
                fs.mkdirSync(dbDir, { recursive: true });
                console.log(`Diretório ${dbDir} criado.`);
                // Tentar novamente a conexão após criar o diretório
                db = new sqlite3.Database(DB_SOURCE, sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE, (err) => {
                    if (err) {
                        console.error(`Erro ao reconectar após criar diretório: ${err.message}`);
                        throw err;
                    } else {
                        console.log("Conectado ao banco de dados SQLite.");
                        initializeDbSchema(db);
                    }
                });
            } else {
                throw err; // Outro erro de cantopen, re-lança
            }
        } else {
            throw err; // Outro erro, re-lança
        }
    } else {
        console.log("Conectado ao banco de dados SQLite.");
        initializeDbSchema(db);
    }
});

function initializeDbSchema(database) {
    // Tabela principal de entradas
    database.run(`CREATE TABLE IF NOT EXISTS entradas (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        titulo TEXT NOT NULL,
        descricao TEXT NOT NULL,
        setor INTEGER,
        data_insercao DATETIME DEFAULT CURRENT_TIMESTAMP,
        swot_categoria TEXT DEFAULT 'Nao Categorizado',
        gut_gravidade INTEGER DEFAULT 0,
        gut_urgencia INTEGER DEFAULT 0,
        gut_tendencia INTEGER DEFAULT 0,
        gut_pontuacao INTEGER DEFAULT 0
    )`, (err) => {
        if (err) {
            console.error(`Erro ao criar tabela 'entradas': ${err.message}`);
        } else {
            console.log("Tabela 'entradas' criada ou já existente.");
        }
    });

    // Nova tabela para respostas fechadas
    database.run(`CREATE TABLE IF NOT EXISTS respostas_fechadas (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        pergunta_id INTEGER NOT NULL,
        resposta TEXT NOT NULL,
        setor INTEGER,
        data_insercao DATETIME DEFAULT CURRENT_TIMESTAMP
    )`, (err) => {
        if (err) {
            console.error(`Erro ao criar tabela 'respostas_fechadas': ${err.message}`);
        } else {
            console.log("Tabela 'respostas_fechadas' criada ou já existente.");
        }
    });
}

module.exports = db;

