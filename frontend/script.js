const API_URL = "http://localhost:3000/projetos";
const LIMITE_ORCAMENTO_GLOBAL = 5000.0;
const LIMITE_DESCRICAO = 140;

// Estado global da aplicação
let projetosCache = [];
let bloqueioAntiSpamAtivo = false;
let ciclosConcluidos = 0;

// Estado do Pomodoro
let tempoRestanteSegundos = 25 * 60;
let duracaoSelecionadaSegundos = 25 * 60;
let intervaloPomodoro = null;

// Seletores principais do DOM
const formProjeto = document.getElementById("formProjeto");
const projetoIdInput = document.getElementById("projetoId");
const codigoInput = document.getElementById("codigo");
const tituloInput = document.getElementById("titulo");
const descricaoInput = document.getElementById("descricao");
const orcamentoInput = document.getElementById("orcamento");
const chaveAcessoInput = document.getElementById("chaveAcesso");
const btnRevelarChave = document.getElementById("btnRevelarChave");
const barraForca = document.getElementById("barraForca");
const textoForca = document.getElementById("textoForca");
const contadorDescricao = document.getElementById("contadorDescricao");
const btnSalvar = document.getElementById("btnSalvar");
const btnCancelarEdicao = document.getElementById("btnCancelarEdicao");
const tituloFormulario = document.getElementById("tituloFormulario");
const corpoTabela = document.getElementById("corpoTabelaProjetos");
const mensagemFeedback = document.getElementById("mensagemFeedback");

const limiteGlobalTexto = document.getElementById("limiteGlobalTexto");
const totalAlocadoTexto = document.getElementById("totalAlocadoTexto");
const saldoDisponivelTexto = document.getElementById("saldoDisponivelTexto");
const alertaOrcamento = document.getElementById("alertaOrcamento");

const btnTema = document.getElementById("btnTema");
const visorPomodoro = document.getElementById("visorPomodoro");
const statusPomodoro = document.getElementById("statusPomodoro");
const btnIniciarPomodoro = document.getElementById("btnIniciarPomodoro");
const btnPausarPomodoro = document.getElementById("btnPausarPomodoro");
const btnReiniciarPomodoro = document.getElementById("btnReiniciarPomodoro");
const contadorCiclosTexto = document.getElementById("contadorCiclos");
const btnRegistrarAcao = document.getElementById("btnRegistrarAcao");

// Formatação monetária em BRL
function formatarMoeda(valor) {
  return Number(valor).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

// Exibição de mensagens de feedback
function mostrarFeedback(texto, tipo = "sucesso") {
  mensagemFeedback.textContent = texto;
  mensagemFeedback.className = `feedback visivel ${tipo}`;
}

function limparFeedback() {
  mensagemFeedback.textContent = "";
  mensagemFeedback.className = "feedback";
}

// Incrementa o contador de ciclos no escopo global da sessão
function incrementarCiclos(quantidade = 1) {
  ciclosConcluidos += Number(quantidade);
  contadorCiclosTexto.textContent = String(ciclosConcluidos);
}

// Contador de caracteres e estado do botão Salvar
function atualizarContadorDescricao() {
  const tamanho = descricaoInput.value.length;
  const restantes = LIMITE_DESCRICAO - tamanho;

  contadorDescricao.textContent = `${restantes} caracteres restantes`;
  contadorDescricao.classList.toggle("contador-excedido", restantes < 0);

  const descricaoValida = tamanho >= 1 && tamanho <= LIMITE_DESCRICAO;
  btnSalvar.disabled = !descricaoValida || bloqueioAntiSpamAtivo;
}

// Medidor de força da chave de acesso (ordem correta: >= 12, >= 8, >= 4)
function atualizarForcaChave() {
  const tamanho = chaveAcessoInput.value.length;
  barraForca.classList.remove("fraca", "media", "forte");

  if (tamanho === 0) {
    textoForca.textContent = "Força: —";
    return;
  }

  if (tamanho >= 12) {
    barraForca.classList.add("forte");
    textoForca.textContent = "Força: Forte (12+ caracteres)";
  } else if (tamanho >= 8) {
    barraForca.classList.add("media");
    textoForca.textContent = "Força: Média (8+ caracteres)";
  } else if (tamanho >= 4) {
    barraForca.classList.add("fraca");
    textoForca.textContent = "Força: Fraca (4+ caracteres)";
  } else {
    textoForca.textContent = "Força: Muito curta (mín. 4 caracteres)";
  }
}

// Revelador de senha: mostra apenas enquanto o mouse está pressionado sobre o botão
function ocultarChaveAcesso() {
  chaveAcessoInput.type = "password";
}

btnRevelarChave.addEventListener("mousedown", () => {
  chaveAcessoInput.type = "text";
});

btnRevelarChave.addEventListener("mouseup", ocultarChaveAcesso);
btnRevelarChave.addEventListener("mouseleave", ocultarChaveAcesso);

// Cálculo numérico do orçamento e controle da tarja de alerta (>= 80%)
function atualizarResumoOrcamento(listaProjetos) {
  const totalAlocado = listaProjetos.reduce((acc, projeto) => {
    return acc + Number(projeto.orcamento || 0);
  }, 0);

  const saldoDisponivel = LIMITE_ORCAMENTO_GLOBAL - totalAlocado;
  const percentualUsado = totalAlocado / LIMITE_ORCAMENTO_GLOBAL;

  limiteGlobalTexto.textContent = formatarMoeda(LIMITE_ORCAMENTO_GLOBAL);
  totalAlocadoTexto.textContent = formatarMoeda(totalAlocado);
  saldoDisponivelTexto.textContent = formatarMoeda(saldoDisponivel);

  if (percentualUsado >= 0.8) {
    alertaOrcamento.classList.add("visivel");
  } else {
    alertaOrcamento.classList.remove("visivel");
  }

  return { totalAlocado, saldoDisponivel };
}

// Limpa o formulário e garante que projetoId fique vazio
function resetarFormularioCompleto() {
  formProjeto.reset();
  projetoIdInput.value = "";
  tituloFormulario.textContent = "Novo Projeto";
  btnCancelarEdicao.classList.add("oculto");
  atualizarContadorDescricao();
  atualizarForcaChave();
}

// Preenche o formulário para edição
function iniciarEdicaoProjeto(id) {
  const projeto = projetosCache.find((item) => Number(item.id) === Number(id));
  if (!projeto) return;

  projetoIdInput.value = projeto.id;
  codigoInput.value = projeto.codigo;
  tituloInput.value = projeto.titulo;
  descricaoInput.value = projeto.descricao;
  orcamentoInput.value = Number(projeto.orcamento).toFixed(2);
  chaveAcessoInput.value = projeto.chave_acesso;

  tituloFormulario.textContent = `Editando Projeto #${projeto.id}`;
  btnCancelarEdicao.classList.remove("oculto");
  limparFeedback();
  atualizarContadorDescricao();
  atualizarForcaChave();

  window.scrollTo({ top: 0, behavior: "smooth" });
}

// Renderiza a tabela limpando tbody antes
function renderizarTabela(listaProjetos) {
  corpoTabela.innerHTML = "";

  if (!Array.isArray(listaProjetos) || listaProjetos.length === 0) {
    corpoTabela.innerHTML = `
      <tr>
        <td colspan="5">Nenhum projeto cadastrado até o momento.</td>
      </tr>
    `;
    return;
  }

  listaProjetos.forEach((projeto) => {
    const tr = document.createElement("tr");

    tr.innerHTML = `
      <td>${projeto.codigo}</td>
      <td>${projeto.titulo}</td>
      <td>${projeto.descricao}</td>
      <td>${formatarMoeda(projeto.orcamento)}</td>
      <td>
        <div class="acoes-linha">
          <button type="button" class="btn btn-secundario btn-editar" data-id="${projeto.id}">Editar</button>
          <button type="button" class="btn btn-perigo btn-excluir" data-id="${projeto.id}">Excluir</button>
        </div>
      </td>
    `;

    corpoTabela.appendChild(tr);
  });

  // Delegação de eventos ou querySelectorAll para botões da tabela
  const botoesEditar = corpoTabela.querySelectorAll(".btn-editar");
  botoesEditar.forEach((botao) => {
    botao.addEventListener("click", () => {
      iniciarEdicaoProjeto(botao.dataset.id);
    });
  });

  const botoesExcluir = corpoTabela.querySelectorAll(".btn-excluir");
  botoesExcluir.forEach((botao) => {
    botao.addEventListener("click", () => {
      excluirProjeto(botao.dataset.id);
    });
  });
}

// GET /projetos
async function carregarProjetos() {
  try {
    const resposta = await fetch(API_URL);
    if (!resposta.ok) {
      throw new Error("Não foi possível carregar os projetos.");
    }

    const dados = await resposta.json();
    projetosCache = dados;
    atualizarResumoOrcamento(projetosCache);
    renderizarTabela(projetosCache);
  } catch (erro) {
    mostrarFeedback(erro.message || "Erro ao conectar com a API.", "erro");
  }
}

// POST ou PUT /projetos
formProjeto.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  limparFeedback();

  const idEditando = projetoIdInput.value.trim();
  const codigo = codigoInput.value.trim();
  const titulo = tituloInput.value.trim();
  const descricao = descricaoInput.value.trim();
  const orcamento = Number(orcamentoInput.value);
  const chaveAcesso = chaveAcessoInput.value;

  if (!codigo || !titulo || !descricao || !chaveAcesso) {
    mostrarFeedback("Preencha todos os campos obrigatórios.", "erro");
    return;
  }

  if (descricao.length > LIMITE_DESCRICAO) {
    mostrarFeedback("A descrição não pode ultrapassar 140 caracteres.", "erro");
    return;
  }

  if (Number.isNaN(orcamento) || orcamento <= 0) {
    mostrarFeedback("O orçamento deve ser maior que R$ 0,00.", "erro");
    return;
  }

  // Calcula saldo disponível considerando o valor atual se estiver editando o mesmo projeto
  const projetoAnterior = idEditando
    ? projetosCache.find((item) => Number(item.id) === Number(idEditando))
    : null;
  const orcamentoAnterior = projetoAnterior ? Number(projetoAnterior.orcamento) : 0;

  const totalAtual = projetosCache.reduce((acc, item) => acc + Number(item.orcamento || 0), 0);
  const saldoRealDisponivel = LIMITE_ORCAMENTO_GLOBAL - (totalAtual - orcamentoAnterior);

  if (orcamento > saldoRealDisponivel) {
    mostrarFeedback(
      `Orçamento excede o saldo disponível (${formatarMoeda(saldoRealDisponivel)}).`,
      "erro"
    );
    return;
  }

  const payload = {
    codigo,
    titulo,
    descricao,
    orcamento,
    chave_acesso: chaveAcesso
  };

  const ehEdicao = Boolean(idEditando);
  const url = ehEdicao ? `${API_URL}/${idEditando}` : API_URL;
  const metodo = ehEdicao ? "PUT" : "POST";

  try {
    const resposta = await fetch(url, {
      method: metodo,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const corpoResposta = await resposta.json();

    if (!resposta.ok) {
      mostrarFeedback(corpoResposta.message || "Falha ao salvar projeto.", "erro");
      return;
    }

    mostrarFeedback(
      corpoResposta.message || (ehEdicao ? "Projeto atualizado!" : "Projeto cadastrado!"),
      "sucesso"
    );
    incrementarCiclos(1);
    resetarFormularioCompleto();
    await carregarProjetos();

    // Anti-spam de 3 segundos após envio bem-sucedido
    bloqueioAntiSpamAtivo = true;
    btnSalvar.disabled = true;
    const textoOriginalBtn = btnSalvar.textContent;
    let segundosRestantes = 3;
    btnSalvar.textContent = `Aguarde ${segundosRestantes}s...`;

    const contadorSpam = setInterval(() => {
      segundosRestantes -= 1;
      if (segundosRestantes > 0) {
        btnSalvar.textContent = `Aguarde ${segundosRestantes}s...`;
      } else {
        clearInterval(contadorSpam);
        bloqueioAntiSpamAtivo = false;
        btnSalvar.textContent = textoOriginalBtn;
        atualizarContadorDescricao();
      }
    }, 1000);
  } catch (erro) {
    mostrarFeedback("Erro de rede ao comunicar com o servidor.", "erro");
  }
});

// DELETE /projetos/:id
async function excluirProjeto(id) {
  const confirmar = window.confirm("Deseja realmente excluir este projeto?");
  if (!confirmar) return;

  try {
    const resposta = await fetch(`${API_URL}/${id}`, {
      method: "DELETE"
    });
    const dados = await resposta.json();

    if (!resposta.ok) {
      mostrarFeedback(dados.message || "Não foi possível excluir o projeto.", "erro");
      return;
    }

    if (projetoIdInput.value === String(id)) {
      resetarFormularioCompleto();
    }

    mostrarFeedback(dados.message || "Projeto excluído com sucesso!", "sucesso");
    await carregarProjetos();
  } catch (erro) {
    mostrarFeedback("Erro ao tentar excluir o projeto.", "erro");
  }
}

// Cancelar edição
btnCancelarEdicao.addEventListener("click", () => {
  resetarFormularioCompleto();
  limparFeedback();
});

// Eventos de digitação em tempo real
descricaoInput.addEventListener("input", atualizarContadorDescricao);
chaveAcessoInput.addEventListener("input", atualizarForcaChave);

// Alternância de tema (Dark Mode)
btnTema.addEventListener("click", () => {
  const escuroAtivo = document.body.classList.toggle("modo-escuro");
  btnTema.textContent = escuroAtivo ? "Voltar ao Claro" : "Ativar Escuro";
});

// Cronômetro Pomodoro
function atualizarVisorPomodoro() {
  const minutos = Math.floor(tempoRestanteSegundos / 60);
  const segundos = tempoRestanteSegundos % 60;

  const mm = String(minutos).padStart(2, "0");
  const ss = String(segundos).padStart(2, "0");
  visorPomodoro.textContent = `${mm}:${ss}`;
}

function iniciarPomodoro() {
  // Evita criar múltiplos intervalos simultâneos
  if (intervaloPomodoro !== null) return;

  if (tempoRestanteSegundos <= 0) {
    tempoRestanteSegundos = duracaoSelecionadaSegundos;
    atualizarVisorPomodoro();
  }

  statusPomodoro.textContent = "Em foco...";

  intervaloPomodoro = setInterval(() => {
    tempoRestanteSegundos -= 1;
    atualizarVisorPomodoro();

    if (tempoRestanteSegundos <= 0) {
      clearInterval(intervaloPomodoro);
      intervaloPomodoro = null;
      tempoRestanteSegundos = 0;
      atualizarVisorPomodoro();
      statusPomodoro.textContent = "Ciclo concluído! Hora de descansar.";
      incrementarCiclos(1);
    }
  }, 1000);
}

function pausarPomodoro() {
  if (intervaloPomodoro !== null) {
    clearInterval(intervaloPomodoro);
    intervaloPomodoro = null;
    statusPomodoro.textContent = "Pausado";
  }
}

function reiniciarPomodoro() {
  pausarPomodoro();
  tempoRestanteSegundos = duracaoSelecionadaSegundos;
  atualizarVisorPomodoro();
  statusPomodoro.textContent = "Cronômetro reiniciado";
}

btnIniciarPomodoro.addEventListener("click", iniciarPomodoro);
btnPausarPomodoro.addEventListener("click", pausarPomodoro);
btnReiniciarPomodoro.addEventListener("click", reiniciarPomodoro);

// Seletores de tempo do Pomodoro via querySelectorAll
const botoesModoFoco = document.querySelectorAll(".modo-foco");
botoesModoFoco.forEach((botao) => {
  botao.addEventListener("click", () => {
    const minutos = Number(botao.dataset.minutos);
    if (!minutos || minutos <= 0) return;

    pausarPomodoro();
    duracaoSelecionadaSegundos = minutos * 60;
    tempoRestanteSegundos = duracaoSelecionadaSegundos;
    atualizarVisorPomodoro();
    statusPomodoro.textContent = `Tempo definido para ${minutos} min`;
  });
});

btnRegistrarAcao.addEventListener("click", () => {
  incrementarCiclos(1);
});

// Inicialização na carga da página
document.addEventListener("DOMContentLoaded", () => {
  atualizarContadorDescricao();
  atualizarForcaChave();
  atualizarVisorPomodoro();
  carregarProjetos();
});