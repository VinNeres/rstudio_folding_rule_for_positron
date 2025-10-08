const vscode = require('vscode');

// --- Funções Auxiliares (Helpers) ---

function isCommentLine(text) {
  return /^\s*#/.test(text);
}

function isRoxygenLine(text) {
  return /^\s*#'/.test(text);
}

function isSectionHyphenLine(text) {
  // Ex: "# nome da seção ----" (4 ou mais hífens)
  return /^\s*#.*-{4,}\s*$/.test(text);
}

function isHashRulerLine(text) {
  // Ex: "#####..." (5 ou mais hashtags)
  return /^\s*#{5,}.*$/.test(text);
}


exports.activate = function(context) {
  console.log('[rstudio-folding] Ativado com lógica hierárquica.');

  const provider = {
    provideFoldingRanges(document, context, token) {
      try {
        const ranges = [];
        const stack = []; // Pilha para controle de chaves { }
        const lineCount = document.lineCount;

        // Variável de estado para controlar a seção de código ativa
        let activeSectionStart = -1;

        for (let i = 0; i < lineCount; i++) {
          const lineText = document.lineAt(i).text;

          // --- REGRA 1: SEPARADORES DE SEÇÃO (Hierarquia Máxima) ---
          // Esta regra define as dobras (folds) mais amplas.
          if (isSectionHyphenLine(lineText) || isHashRulerLine(lineText)) {
            // Se já existe uma seção aberta, nós a fechamos na linha anterior a esta.
            if (activeSectionStart !== -1 && activeSectionStart < i - 1) {
              ranges.push(new vscode.FoldingRange(activeSectionStart, i - 1, vscode.FoldingRangeKind.Region));
            }
            // A linha atual se torna o início da NOVA seção.
            activeSectionStart = i;
          }

          // --- REGRA 2: BLOCOS AUTO-CONTIDOS (Roxygen) ---
          // Esta regra é independente e dobra apenas o bloco de Roxygen.
          if (isRoxygenLine(lineText)) {
            let start = i;
            let end = i;
            // Avança enquanto a próxima linha também for Roxygen
            while (end + 1 < lineCount && isRoxygenLine(document.lineAt(end + 1).text)) {
              end++;
            }
            if (end > start) {
              ranges.push(new vscode.FoldingRange(start, end, vscode.FoldingRangeKind.Comment));
              i = end; // Pula as linhas já processadas
              continue; // Continua para a próxima iteração
            }
          }
          
          // --- REGRA 3: FOLDING POR CHAVES { } ---
          // Esta regra funciona dentro das seções maiores.
          // Ignora linhas que são inteiramente comentários para contar as chaves.
          if (!isCommentLine(lineText)) {
            const opens = (lineText.match(/{/g) || []).length;
            const closes = (lineText.match(/}/g) || []).length;

            for (let k = 0; k < opens; k++) {
              stack.push(i);
            }

            for (let k = 0; k < closes; k++) {
              const start = stack.pop();
              if (start !== undefined && start < i) {
                ranges.push(new vscode.FoldingRange(start, i, vscode.FoldingRangeKind.Region));
              }
            }
          }
        }

        // --- FINALIZAÇÃO ---
        // Se, ao final do arquivo, ainda houver uma seção ativa,
        // fecha ela na última linha do documento.
        if (activeSectionStart !== -1 && activeSectionStart < lineCount - 1) {
          ranges.push(new vscode.FoldingRange(activeSectionStart, lineCount - 1, vscode.FoldingRangeKind.Region));
        }

        return ranges;
      } catch (err) {
        console.error('[rstudio-folding] Erro ao prover folding ranges', err);
        return [];
      }
    }
  };

  // Registra o provedor para todas as linguagens relevantes do ecossistema R
  const languages = ['r', 'rmd', 'rmarkdown', 'quarto'];
  for (const lang of languages) {
    context.subscriptions.push(vscode.languages.registerFoldingRangeProvider({ language: lang }, provider));
  }
};

exports.deactivate = function() {
  console.log('[rstudio-folding] Desativado.');
};