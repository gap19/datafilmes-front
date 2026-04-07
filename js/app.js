const URL_BASE = "http://localhost:5000";

// Mapeamento de valores internos
const ROTULO_STATUS = {
  quero_ver:  "Quero ver",
  assistindo: "Assistindo",
  assistido:  "Assistido",
};


// Serviço de API
// Centraliza todas as chamadas HTTP ao backend Flask

const ServicoAPI = {

  async listarGeneros() {
    const resposta = await fetch(`${URL_BASE}/generos`);
    return resposta.json();
  },

  async cadastrarGenero(nome) {
    const resposta = await fetch(`${URL_BASE}/genero`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nome }),
    });
    // Retorna dados + status para o chamador decidir como tratar
    return { dados: await resposta.json(), status: resposta.status };
  },

  async listarFilmes(parametros = {}) {
    // Monta query string dinamicamente, incluindo apenas filtros preenchidos
    const query = new URLSearchParams();
    if (parametros.status)    query.set("status", parametros.status);
    if (parametros.genero_id) query.set("genero_id", parametros.genero_id);
    if (parametros.busca)     query.set("busca", parametros.busca);

    const resposta = await fetch(`${URL_BASE}/filmes?${query.toString()}`);
    return resposta.json();
  },

  async buscarFilme(id) {
    const resposta = await fetch(`${URL_BASE}/filme/${id}`);
    return resposta.json();
  },

  async cadastrarFilme(dados) {
    const resposta = await fetch(`${URL_BASE}/filme`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dados),
    });
    return { dados: await resposta.json(), status: resposta.status };
  },

  async atualizarFilme(id, dados) {
    const resposta = await fetch(`${URL_BASE}/filme/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dados),
    });
    return { dados: await resposta.json(), status: resposta.status };
  },

  async removerFilme(id) {
    const resposta = await fetch(`${URL_BASE}/filme/${id}`, {
      method: "DELETE",
    });
    return { dados: await resposta.json(), status: resposta.status };
  },

  async obterEstatisticas() {
    const resposta = await fetch(`${URL_BASE}/estatisticas`);
    return resposta.json();
  },
};


// Navegação (sistema de abas SPA)

let secaoAtual = "catalogo";

function navegarPara(nomeDaSecao) {
  // Remove estado ativo de todas as seções e botões
  document.querySelectorAll(".secao").forEach((secao) => {
    secao.classList.remove("secao--ativa");
  });
  document.querySelectorAll(".nav__botao").forEach((botao) => {
    botao.classList.remove("nav__botao--ativo");
  });

  // Ativa a seção e o botão correspondentes
  const secaoAlvo = document.getElementById(`secao-${nomeDaSecao}`);
  const botaoAlvo = document.querySelector(`[data-secao="${nomeDaSecao}"]`);

  if (secaoAlvo) secaoAlvo.classList.add("secao--ativa");
  if (botaoAlvo) botaoAlvo.classList.add("nav__botao--ativo");

  secaoAtual = nomeDaSecao;

  // Carrega dados sob demanda ao navegar para a seção
  if (nomeDaSecao === "catalogo") carregarCatalogo();
  if (nomeDaSecao === "estatisticas") carregarEstatisticas();
  if (nomeDaSecao === "adicionar") carregarGenerosNoFormulario();
}

function inicializarNavegacao() {
  document.querySelectorAll(".nav__botao").forEach((botao) => {
    botao.addEventListener("click", () => {
      const secao = botao.dataset.secao;
      // Limpa o formulário ao abrir a aba de adicionar (evita dados residuais)
      if (secao === "adicionar") limparFormulario();
      navegarPara(secao);
    });
  });
}


// Catálogo

async function carregarCatalogo() {
  // Coleta os valores atuais dos filtros para enviar à API
  const parametros = {
    status:    document.getElementById("filtro-status").value,
    genero_id: document.getElementById("filtro-genero").value,
    busca:     document.getElementById("filtro-busca").value,
  };

  const filmes = await ServicoAPI.listarFilmes(parametros);
  const grid = document.getElementById("grid-filmes");
  const mensagemVazia = document.getElementById("mensagem-vazia");

  grid.innerHTML = "";

  if (filmes.length === 0) {
    mensagemVazia.style.display = "block";
    return;
  }

  mensagemVazia.style.display = "none";
  filmes.forEach((filme) => {
    grid.appendChild(criarCardFilme(filme));
  });
}

function criarCardFilme(filme) {
  const card = document.createElement("div");
  card.classList.add("card");

  // Monta o HTML do card com renderização condicional para campos opcionais
  card.innerHTML = `
    <div class="card__titulo">
      ${filme.titulo}
      ${filme.ano ? `<span class="card__ano">(${filme.ano})</span>` : ""}
    </div>
    ${filme.genero ? `<span class="card__genero">${filme.genero.nome}</span>` : ""}
    <div class="card__nota">${gerarEstrelasHTML(filme.nota)}</div>
    ${filme.status ? `<span class="badge badge--${filme.status}">${ROTULO_STATUS[filme.status]}</span>` : ""}
    ${filme.comentario ? `<p class="card__comentario">"${filme.comentario}"</p>` : ""}
    <div class="card__acoes">
      <button class="botao botao--secundario" onclick="editarFilme(${filme.id})">Editar</button>
      <button class="botao botao--perigo" onclick="confirmarRemocao(${filme.id}, '${filme.titulo}')">Excluir</button>
    </div>
  `;

  return card;
}

function gerarEstrelasHTML(nota) {
  if (nota === null || nota === undefined) return "Sem nota";

  let html = "";
  for (let i = 1; i <= 5; i++) {
    if (nota >= i) {
      html += "★";          // estrela cheia
    } else if (nota >= i - 0.5) {
      html += "⯨";          // meia estrela
    } else {
      html += "☆";          // estrela vazia
    }
  }
  return `${html} <small>(${nota})</small>`;
}


// Formulário (adicionar / editar)

async function carregarGenerosNoFormulario() {
  const generos = await ServicoAPI.listarGeneros();
  const selectFormulario = document.getElementById("campo-genero");
  const selectFiltro = document.getElementById("filtro-genero");

  // Preserva a seleção atual antes de reconstruir as options
  const valorAtualForm = selectFormulario.value;
  selectFormulario.innerHTML = '<option value="">Selecione...</option>';
  generos.forEach((genero) => {
    selectFormulario.innerHTML += `<option value="${genero.id}">${genero.nome}</option>`;
  });
  selectFormulario.value = valorAtualForm;

  // Atualiza também o select de filtro do catálogo
  const valorAtualFiltro = selectFiltro.value;
  selectFiltro.innerHTML = '<option value="">Todos os gêneros</option>';
  generos.forEach((genero) => {
    selectFiltro.innerHTML += `<option value="${genero.id}">${genero.nome}</option>`;
  });
  selectFiltro.value = valorAtualFiltro;
}

function limparFormulario() {
  document.getElementById("campo-id").value = "";
  document.getElementById("campo-titulo").value = "";
  document.getElementById("campo-ano").value = "";
  document.getElementById("campo-genero").value = "";
  document.getElementById("campo-nota").value = "";
  document.getElementById("campo-status").value = "";
  document.getElementById("campo-comentario").value = "";
  // Restaura o formulário ao modo de criação
  document.getElementById("titulo-formulario").textContent = "Adicionar Filme";
  document.getElementById("botao-salvar").textContent = "Salvar";
  document.getElementById("botao-cancelar").style.display = "none";
  definirNotaEstrelas(0);
}

async function editarFilme(filmeId) {
  const filme = await ServicoAPI.buscarFilme(filmeId);
  navegarPara("adicionar");

  // Preenche o formulário com os dados do filme existente
  document.getElementById("campo-id").value = filme.id;
  document.getElementById("campo-titulo").value = filme.titulo;
  document.getElementById("campo-ano").value = filme.ano || "";
  document.getElementById("campo-status").value = filme.status || "";
  document.getElementById("campo-comentario").value = filme.comentario || "";
  document.getElementById("campo-nota").value = filme.nota || "";

  // Carrega gêneros antes de definir o valor selecionado
  await carregarGenerosNoFormulario();
  document.getElementById("campo-genero").value = filme.genero ? filme.genero.id : "";

  definirNotaEstrelas(filme.nota || 0);

  // Alterna o formulário para modo de edição
  document.getElementById("titulo-formulario").textContent = "Editar Filme";
  document.getElementById("botao-salvar").textContent = "Atualizar";
  document.getElementById("botao-cancelar").style.display = "inline-block";
}

async function salvarFilme(evento) {
  evento.preventDefault();

  // campo-id preenchido = edição; vazio = criação
  const filmeId = document.getElementById("campo-id").value;
  const dados = {
    titulo:     document.getElementById("campo-titulo").value.trim(),
    ano:        parseInt(document.getElementById("campo-ano").value) || null,
    genero_id:  parseInt(document.getElementById("campo-genero").value) || null,
    nota:       parseFloat(document.getElementById("campo-nota").value) || null,
    status:     document.getElementById("campo-status").value || null,
    comentario: document.getElementById("campo-comentario").value.trim() || null,
  };

  const resultado = filmeId
    ? await ServicoAPI.atualizarFilme(filmeId, dados)
    : await ServicoAPI.cadastrarFilme(dados);

  if (resultado.status >= 200 && resultado.status < 300) {
    exibirToast(filmeId ? "Filme atualizado!" : "Filme adicionado!");
    limparFormulario();
    navegarPara("catalogo");
  } else {
    exibirToast(resultado.dados.erro || "Erro ao salvar.", true);
  }
}

async function confirmarRemocao(filmeId, titulo) {
  if (!confirm(`Deseja realmente excluir "${titulo}"?`)) return;

  const resultado = await ServicoAPI.removerFilme(filmeId);

  if (resultado.status === 200) {
    exibirToast("Filme removido!");
    carregarCatalogo();
  } else {
    exibirToast("Erro ao remover filme.", true);
  }
}

function inicializarFormulario() {
  document.getElementById("formulario-filme").addEventListener("submit", salvarFilme);
  document.getElementById("botao-cancelar").addEventListener("click", () => {
    limparFormulario();
    navegarPara("catalogo");
  });
}


// Seletor de estrelas (componente interativo de nota)

let notaSelecionada = 0;

function inicializarEstrelas() {
  const container = document.getElementById("seletor-estrelas");
  container.innerHTML = "";

  for (let i = 1; i <= 5; i++) {
    const estrela = document.createElement("span");
    estrela.classList.add("estrela");
    estrela.textContent = "☆";
    estrela.dataset.valor = i;

    estrela.addEventListener("click", (evento) => {
      // Detecta clique na metade esquerda para permitir meia-estrela
      const rect = estrela.getBoundingClientRect();
      const metadeEsquerda = (evento.clientX - rect.left) < (rect.width / 2);
      const nota = metadeEsquerda ? i - 0.5 : i;
      // Clique na mesma nota = desmarcar (toggle)
      definirNotaEstrelas(notaSelecionada === nota ? 0 : nota);
    });

    estrela.addEventListener("mousemove", (evento) => {
      const rect = estrela.getBoundingClientRect();
      const metadeEsquerda = (evento.clientX - rect.left) < (rect.width / 2);
      destacarEstrelas(metadeEsquerda ? i - 0.5 : i);
    });

    // Ao sair do hover, volta para a nota efetivamente selecionada
    estrela.addEventListener("mouseleave", () => destacarEstrelas(notaSelecionada));

    container.appendChild(estrela);
  }
}

function definirNotaEstrelas(nota) {
  notaSelecionada = nota;
  document.getElementById("campo-nota").value = nota || "";
  destacarEstrelas(nota);
}

function destacarEstrelas(valor) {
  const estrelas = document.querySelectorAll("#seletor-estrelas .estrela");
  estrelas.forEach((estrela) => {
    const valorEstrela = parseFloat(estrela.dataset.valor);
    if (valorEstrela <= valor) {
      estrela.textContent = "★";
      estrela.classList.add("estrela--ativa");
    } else if (valorEstrela - 0.5 <= valor && valor > 0) {
      estrela.textContent = "⯨";  // meia estrela no hover/seleção
      estrela.classList.add("estrela--ativa");
    } else {
      estrela.textContent = "☆";
      estrela.classList.remove("estrela--ativa");
    }
  });
}


// Filtros

let temporizadorBusca = null;

function inicializarFiltros() {
  // Debounce de 400ms no campo de busca para evitar requisições a cada tecla
  document.getElementById("filtro-busca").addEventListener("input", () => {
    clearTimeout(temporizadorBusca);
    temporizadorBusca = setTimeout(() => carregarCatalogo(), 400);
  });

  // Selects disparam recarregamento imediato ao mudar
  document.getElementById("filtro-status").addEventListener("change", carregarCatalogo);
  document.getElementById("filtro-genero").addEventListener("change", carregarCatalogo);
}


// Estatísticas

async function carregarEstatisticas() {
  const stats = await ServicoAPI.obterEstatisticas();

  document.getElementById("stat-total").textContent = stats.total_filmes;
  document.getElementById("stat-media").textContent = stats.media_notas.toFixed(1);
  document.getElementById("stat-genero-top").textContent =
    stats.genero_mais_assistido ? stats.genero_mais_assistido.nome : "—";

  // Evita divisão por zero ao calcular porcentagens
  const total = stats.total_filmes || 1;
  const assistido  = stats.por_status.assistido  || 0;
  const assistindo = stats.por_status.assistindo || 0;
  const queroVer   = stats.por_status.quero_ver  || 0;

  document.getElementById("stat-assistido").textContent = assistido;
  document.getElementById("stat-assistindo").textContent = assistindo;
  document.getElementById("stat-quero-ver").textContent = queroVer;

  document.getElementById("barra-assistido").style.width  = `${(assistido / total) * 100}%`;
  document.getElementById("barra-assistindo").style.width = `${(assistindo / total) * 100}%`;
  document.getElementById("barra-quero-ver").style.width  = `${(queroVer / total) * 100}%`;
}


// Modal de gênero

function inicializarModalGenero() {
  const modal = document.getElementById("modal-genero");
  const campoNome = document.getElementById("modal-genero-nome");

  document.getElementById("botao-novo-genero").addEventListener("click", () => {
    modal.style.display = "flex";
    campoNome.value = "";
    campoNome.focus();
  });

  document.getElementById("modal-genero-cancelar").addEventListener("click", () => {
    modal.style.display = "none";
  });

  // Fecha o modal ao clicar no overlay (fora do conteúdo)
  modal.addEventListener("click", (evento) => {
    if (evento.target === modal) modal.style.display = "none";
  });

  document.getElementById("modal-genero-salvar").addEventListener("click", async () => {
    const nome = campoNome.value.trim();
    if (!nome) {
      exibirToast("Informe o nome do gênero.", true);
      return;
    }

    const resultado = await ServicoAPI.cadastrarGenero(nome);

    if (resultado.status === 201) {
      exibirToast(`Gênero "${nome}" cadastrado!`);
      modal.style.display = "none";
      // Recarrega os selects e já seleciona o gênero recém-criado
      await carregarGenerosNoFormulario();
      document.getElementById("campo-genero").value = resultado.dados.id;
    } else {
      exibirToast(resultado.dados.erro || "Erro ao cadastrar gênero.", true);
    }
  });
}


// Toast (notificação temporária)

function exibirToast(mensagem, erro = false) {
  const toast = document.getElementById("toast");
  toast.textContent = mensagem;
  toast.className = erro ? "toast toast--erro" : "toast";
  toast.style.display = "block";
  // Auto-dismiss após 3 segundos
  setTimeout(() => { toast.style.display = "none"; }, 3000);
}


// Inicialização

document.addEventListener("DOMContentLoaded", () => {
  inicializarNavegacao();
  inicializarFormulario();
  inicializarEstrelas();
  inicializarFiltros();
  inicializarModalGenero();
  carregarGenerosNoFormulario();
  carregarCatalogo();
});
