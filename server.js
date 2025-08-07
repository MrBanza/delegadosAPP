// server.js
const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');
const db = require('./database.js');

const app = express(); // <--- app é definido aqui!

const PORT = 3000;

// Configura o EJS como motor de template
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Configura o diretório 'public' para servir arquivos estáticos (CSS, etc.)
app.use(express.static(path.join(__dirname, 'public')));

// Middleware para parsear o corpo das requisições POST
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());

// Perguntas (mantido para o seletor)
const perguntas = {
    forca: [
        "O que fortalece a ação evangelizadora?",
        "Quais as qualidades destas ações?",
        "Essas práticas são parecidas com as práticas de Jesus?"
    ],
    fraqueza: [
        "O que não está contribuindo para a evangelização?",
        "Quais práticas estão tornando difíceis este caminho?"
    ],
    oportunidade: [
        "Quais caminhos podemos explorar para desenvolver uma nova forma de agir que nos ajude nos processos e projetos nas pastorais, serviços e movimentos?",
        "O que a minha volta pode favorecer a ação evangelizadora da minha paróquia?",
        "O que você acredita que poderia ser melhorado em nossa comunidade/pastoral, considerando todos os aspectos, desde pequenos detalhes, como a estrutura física (limpeza, iluminação, acessibilidade), até aspectos mais amplos, como a acolhida, a liturgia, os serviços pastorais, a evangelização e o nosso testemunho cristão?",
        "Quais fatores podem ajudar a minha comunidade / paróquia a adotar uma visão ecológica , destacando a urgência de proteger o planeta ?"
    ],
    ameaca: [
        "Na minha realidade externa, no meu entorno, o que pode nos prejudicar?",
        "O que da sociedade em que estamos pode ser impeditivo nas nossas ações?"
    ]
};

const perguntas_fechadas = [
    {
        id: 1,
        pergunta: "Com que frequência você participa das atividades da sua paróquia?",
        opcoes: ["Diariamente", "Semanalmente", "Mensalmente", "Raramente", "Nunca"]
    },
    {
        id: 2,
        pergunta: "Você se sente acolhido(a) na sua comunidade paroquial?",
        opcoes: ["Sempre", "Na maioria das vezes", "Às vezes", "Raramente", "Nunca"]
    },
    {
        id: 3,
        pergunta: "Você considera a liturgia da sua paróquia participativa e inspiradora?",
        opcoes: ["Sempre", "Na maioria das vezes", "Às vezes", "Raramente", "Nunca"]
    },
    {
        id: 4,
        pergunta: "Você percebe a preocupação da sua paróquia com questões sociais e ambientais?",
        opcoes: ["Sempre", "Na maioria das vezes", "Às vezes", "Raramente", "Nunca"]
    }
];

// Opções de Setor atualizadas
const setores_opcoes = {
    1: "Setor 1 - Igreja Matriz Santa Ana",
    2: "Setor 2 - Capelas São Vicente de Paulo, São João Batista, Imaculada Conceição e Nossa Sra. Aparecida",
    3: "Setor 3 - Capelas Espírito Santo, Sagrado Coração, Santo Antônio, Nossa Sra. da Anunciação e Chaga de Amor",
    4: "Setor 4 - Capelas São Pedro e São Paulo, Santa Edwiges, Santa Terezinha",
    5: "Setor 5 - Capela São José"
};

// Função auxiliar para obter o nome do setor pelo ID
// AGORA A VARIÁVEL 'app' JÁ FOI DEFINIDA ANTES, ENTÃO FUNCIONARÁ.
app.locals.getSetorNome = (setorId) => {
    return setores_opcoes[setorId] || `Setor ${setorId} (Não Mapeado)`;
};


// Rota para o formulário de inserção (página inicial)
app.get("/", (req, res) => {
    res.render("index", { perguntas: perguntas, setores_opcoes: setores_opcoes, perguntas_fechadas: perguntas_fechadas });
});

app.post("/adicionar", (req, res) => {
    const { pergunta_selecionada, descricao, setor } = req.body;

    // Validação básica para perguntas abertas
    if (!pergunta_selecionada || !descricao || !setor) {
        return res.status(400).send("Todos os campos são obrigatórios para a pergunta aberta.");
    }

    // Inserir pergunta aberta no banco de dados
    db.run("INSERT INTO entradas (titulo, descricao, setor) VALUES (?, ?, ?)",
        [pergunta_selecionada, descricao, setor],
        function (err) {
            if (err) {
                console.error(`Erro ao salvar a contribuição aberta: ${err.message}`);
                return res.status(500).send("Erro ao salvar a contribuição aberta.");
            }
            console.log(`Uma nova entrada aberta foi adicionada com o ID: ${this.lastID}`);

            // Processar e inserir respostas fechadas
            perguntas_fechadas.forEach(pf => {
                const resposta_fechada = req.body[`pergunta_fechada_${pf.id}`];
                if (resposta_fechada) {
                    db.run("INSERT INTO respostas_fechadas (pergunta_id, resposta, setor) VALUES (?, ?, ?)",
                        [pf.id, resposta_fechada, setor],
                        function (err) {
                            if (err) {
                                console.error(`Erro ao salvar resposta fechada para a pergunta ${pf.id}: ${err.message}`);
                            } else {
                                console.log(`Resposta fechada para a pergunta ${pf.id} adicionada com o ID: ${this.lastID}`);
                            }
                        }
                    );
                }
            });

            res.redirect("/lista");
        }
    );
});

// Rota para a lista de contribuições
app.get("/lista", (req, res) => {
    db.all("SELECT * FROM entradas ORDER BY data_insercao DESC", [], (err, rows) => {
        if (err) {
            console.error(err.message);
            return res.status(500).send("Erro ao carregar as contribuições.");
        }
        res.render("lista", { entradas: rows });
    });
});

// Rota para estatísticas
app.get("/estatisticas", (req, res) => {
    const estatisticas = {};
    let completedQueries = 0;
    const totalQueries = perguntas_fechadas.length;

    if (totalQueries === 0) {
        return res.render("estatisticas", { estatisticas: {}, setores_opcoes: setores_opcoes, perguntas_fechadas: perguntas_fechadas });
    }

    perguntas_fechadas.forEach(pergunta_fechada => {
        const query = `SELECT resposta, COUNT(*) as count FROM respostas_fechadas WHERE pergunta_id = ? GROUP BY resposta`;
        db.all(query, [pergunta_fechada.id], (err, rows) => {
            if (err) {
                console.error(`Erro ao buscar estatísticas para a pergunta ${pergunta_fechada.id}: ${err.message}`);
                estatisticas[pergunta_fechada.id] = { error: "Erro ao carregar dados" };
            } else {
                estatisticas[pergunta_fechada.id] = rows;
            }
            completedQueries++;
            if (completedQueries === totalQueries) {
                res.render("estatisticas", { estatisticas: estatisticas, setores_opcoes: setores_opcoes, perguntas_fechadas: perguntas_fechadas });
            }
        });
    });
});

// Inicia o servidor
app.listen(PORT, () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);
});