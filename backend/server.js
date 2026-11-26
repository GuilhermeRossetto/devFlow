const express = require("express");
const cors = require("cors");
const db = require("./db");

const app = express();
const PORT = 3000;


app.use(cors());
app.use(express.json());

// GET
app.get("/projetos", (req, res) => {
  const sql = "SELECT id, codigo, titulo, descricao, orcamento, chave_acesso, criado_em FROM projetos ORDER BY id DESC";

  db.query(sql, (err, results) => {
    if (err) {
      console.error("Erro ao buscar projetos:", err);
      return res.status(500).json({ message: "Erro interno ao consultar projetos." });
    }
    return res.status(200).json(results);
  });
});

// POST
app.post("/projetos", (req, res) => {
  const { codigo, titulo, descricao, orcamento, chave_acesso } = req.body;

  const codigoLimpo = typeof codigo === "string" ? codigo.trim() : "";
  const tituloLimpo = typeof titulo === "string" ? titulo.trim() : "";
  const descricaoLimpa = typeof descricao === "string" ? descricao.trim() : "";
  const chaveLimpa = typeof chave_acesso === "string" ? chave_acesso : "";
  const orcamentoNum = Number(orcamento);

  if (!codigoLimpo || !tituloLimpo || !descricaoLimpa || !chaveLimpa || Number.isNaN(orcamentoNum) || orcamentoNum <= 0) {
    return res.status(400).json({
      message: "Dados inválidos. Verifique código, título, descrição, orçamento (> 0) e chave de acesso."
    });
  }

  const sql = `
    INSERT INTO projetos (codigo, titulo, descricao, orcamento, chave_acesso)
    VALUES (?, ?, ?, ?, ?)
  `;
  const params = [codigoLimpo, tituloLimpo, descricaoLimpa, orcamentoNum.toFixed(2), chaveLimpa];

  db.query(sql, params, (err, result) => {
    if (err) {
      if (err.code === "ER_DUP_ENTRY") {
        return res.status(409).json({
          message: `Já existe um projeto cadastrado com o código "${codigoLimpo}".`
        });
      }
      console.error("Erro ao inserir projeto:", err);
      return res.status(500).json({ message: "Erro interno ao cadastrar o projeto." });
    }

    return res.status(201).json({
      id: result.insertId,
      codigo: codigoLimpo,
      titulo: tituloLimpo,
      descricao: descricaoLimpa,
      orcamento: Number(orcamentoNum.toFixed(2)),
      chave_acesso: chaveLimpa,
      message: "Projeto cadastrado com sucesso!"
    });
  });
});

// PUT 
app.put("/projetos/:id", (req, res) => {
  const id = Number(req.params.id);
  const { codigo, titulo, descricao, orcamento, chave_acesso } = req.body;

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "ID de projeto inválido." });
  }

  const codigoLimpo = typeof codigo === "string" ? codigo.trim() : "";
  const tituloLimpo = typeof titulo === "string" ? titulo.trim() : "";
  const descricaoLimpa = typeof descricao === "string" ? descricao.trim() : "";
  const chaveLimpa = typeof chave_acesso === "string" ? chave_acesso : "";
  const orcamentoNum = Number(orcamento);

  if (!codigoLimpo || !tituloLimpo || !descricaoLimpa || !chaveLimpa || Number.isNaN(orcamentoNum) || orcamentoNum <= 0) {
    return res.status(400).json({
      message: "Dados inválidos para atualização. Verifique os campos obrigatórios."
    });
  }

  const sql = `
    UPDATE projetos
    SET codigo = ?, titulo = ?, descricao = ?, orcamento = ?, chave_acesso = ?
    WHERE id = ?
  `;
  
  const params = [codigoLimpo, tituloLimpo, descricaoLimpa, orcamentoNum.toFixed(2), chaveLimpa, id];

  db.query(sql, params, (err, result) => {
    if (err) {
      if (err.code === "ER_DUP_ENTRY") {
        return res.status(409).json({
          message: `O código "${codigoLimpo}" já pertence a outro projeto.`
        });
      }
      console.error("Erro ao atualizar projeto:", err);
      return res.status(500).json({ message: "Erro interno ao atualizar o projeto." });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Projeto não encontrado." });
    }

    return res.status(200).json({
      id,
      codigo: codigoLimpo,
      titulo: tituloLimpo,
      descricao: descricaoLimpa,
      orcamento: Number(orcamentoNum.toFixed(2)),
      chave_acesso: chaveLimpa,
      message: "Projeto atualizado com sucesso!"
    });
  });
});

// DELETE
app.delete("/projetos/:id", (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "ID de projeto inválido." });
  }

  const sql = "DELETE FROM projetos WHERE id = ?";

  db.query(sql, [id], (err, result) => {
    if (err) {
      console.error("Erro ao excluir projeto:", err);
      return res.status(500).json({ message: "Erro interno ao excluir o projeto." });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Projeto não encontrado para exclusão." });
    }

    return res.status(200).json({ message: "Projeto removido com sucesso!" });
  });
});

app.listen(PORT, () => {
  console.log(`Servidor DevFlow rodando em http://localhost:${PORT}`);
});