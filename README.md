# DataFilmes — Frontend

Interface web para catálogo pessoal de filmes. Single Page Application (SPA) desenvolvida com HTML, CSS e JavaScript puro, sem frameworks.

## Tecnologias

- HTML5
- CSS3 (custom properties, flexbox, grid)
- JavaScript vanilla (ES6+)

## Estrutura do projeto

```
datafilmes-front/
├── index.html    # Página principal (SPA)
├── css/
│   └── style.css # Estilos personalizados (tema escuro)
└── js/
    └── app.js    # Lógica do cliente e chamadas à API
```

## Como executar

Abra o arquivo `index.html` diretamente no navegador.

> O frontend se comunica com a API em `http://localhost:5000`. Certifique-se de que o backend esteja rodando. Para alterar o endereço, edite a constante `URL_BASE` em `js/app.js`.

## Funcionalidades

- Catálogo de filmes exibidos em cards
- Cadastro, edição e remoção de filmes
- Avaliação com estrelas de 0.5 a 5.0
- Classificação por status: **Quero ver**, **Assistindo** e **Assistido**
- Organização por gêneros (com cadastro rápido via modal)
- Busca por título e filtros combinados (status + gênero)
- Painel de estatísticas com total, média de notas, gênero favorito e distribuição por status
- Notificações toast para feedback ao usuário
