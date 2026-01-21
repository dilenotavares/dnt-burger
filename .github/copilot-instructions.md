## Visão Geral do Projeto

O DNT Burger é um aplicativo web para pedidos em restaurantes com arquitetura de múltiplas páginas. Os usuários navegam pelas páginas `index.html` (página inicial), `burgers.html` (seleção de hambúrgueres/bebidas) e `bebidas.html` (catálogo de bebidas) para fazer pedidos via API do WhatsApp.

**Conjunto de tecnologias:** JavaScript puro, HTML5, CSS3, Vite, configuração TypeScript (arquivo `index.tsx` não utilizado)

## Arquitetura e Fluxo de Dados

### Gerenciamento de Estado
- **Objeto global único** `currentOrder` em `script.js` mantém:

- `burger`: objeto do produto hambúrguer selecionado
- `drink`: objeto do produto bebida selecionada
- `total`: total do pedido calculado em BRL
- **Arrays de produtos** `burgers[]` e `drinks[]` simulam um banco de dados com objetos fictícios contendo `id`, `name`, `category`, `price` e `image`.

### Estrutura da Página
- **index.html**: Página inicial/principal com produtos em destaque
- **burgers.html**: Interface principal de pedidos com duas grades de produtos (`#burger-grid`, `#drinks-grid`)
- **bebidas.html**: Página adicional do catálogo de bebidas
- **style.css**: Estilo global com variáveis ​​CSS (`--primary-color: #FE6A0F`, tema escuro `#141414`)
- **burgers.css**: Estilos de cartão/grade específicos da página para a interface de pedidos

### Principais Pontos de Integração
1. **Renderização de Produtos** → `renderProducts()` cria cartões DOM dinamicamente via `createCardHTML()`
2. **Lógica de Seleção** → `selectProduct(type, id)` gerencia o comportamento dos botões de opção (um hambúrguer + bebida opcional)
3. **Resumo do Pedido** → `updateTotal()` atualiza a visibilidade da barra de rodapé e a formatação do preço
4. **Integração com o WhatsApp** → `finalizarPedido()` gera uma mensagem codificada com a URL `wa.me/{phoneNumber}`
- Requer um número de telefone no formato: `5591985605052` (código do país + área + número)
- O modelo da mensagem inclui formatação de emojis e moeda BRL

## Padrões Críticos

### Mecânica de Seleção
- **Um hambúrguer obrigatório** (obrigatório para finalizar a compra), **nenhuma ou uma bebida** (opcional)
- Clicar no mesmo produto → alterna a seleção (define `currentOrder[type] = null`)
- Clicar em um produto diferente → remove a seleção visual anterior e atualiza o estado
- A classe CSS `.selected` marca visualmente os itens selecionados
- **Caso extremo de deseleção**: Clicar em um item já selecionado remove a seleção
- Implementado na função `selectProduct()` do arquivo `script.js` (linhas 78-105)

### Formatação de Moeda
Todos os preços usam `formatCurrency()`, que retorna BRL localizado:
```javascript
value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
```

### Rodapé do Resumo do Pedido
- Oculto por padrão, aparece (classe `.active`) somente quando o hambúrguer é selecionado
- A contagem do carrinho mostra `1` (somente hambúrguer) ou `2` (hambúrguer + bebida)
- Atualiza a cada seleção de produto via `updateTotal()`

### Alternar menu móvel
- O ícone de menu (hambúrguer) em `script.js` (linha 157) alterna a visibilidade da navegação
- Define o posicionamento absoluto e a sobreposição de fundo escuro para a navegação móvel

## Fluxo de Trabalho de Desenvolvimento

### Compilar e Executar
```bash
npm install
npm run dev # Executa o servidor de desenvolvimento do Vite na porta 3000
npm run build # Cria o pacote de produção
npm run preview # Pré-visualiza a versão de produção
```

### Organização de Arquivos
- **Recursos públicos**: `./assets/img/` (imagens de produtos, favicon)
- **Estilos**: CSS carregado via tags `<link>` no cabeçalho HTML
- **Scripts**: Um único arquivo `script.js` carregado antes da tag de fechamento do corpo
- **.env.local**: Contém a chave `GEMINI_API_KEY` (configurada, mas não utilizada na versão atual)

## Diretrizes de Modificação

### Adicionando Novos Produtos
1. Adicione o objeto ao array `burgers[]` ou `drinks[]` com os campos obrigatórios: `id`, `name`, `category`, `price`, `image`
2. Garanta IDs únicos (hambúrgueres: 1-99, bebidas: 101-199, conforme a convenção)
3. O caminho da imagem deve existir em `./assets/img/`

### Personalizando a integração com o WhatsApp
- Alterar o número de telefone em `finalizarPedido()` (atual: `5591985605052`)
- O formato da mensagem suporta emojis em Markdown; preservar `\n` para quebras de linha
- Manter `encodeURIComponent()` para segurança da URL

### Convenções de Estilo
- Cor primária: `--primary-color` (laranja `#FE6A0F`)
- Fundo: `--bg-color` (escuro `#141414`)
- Fundo do card: `--bg-card` (ligeiramente mais claro `#1f1f1f`)
- Fontes: Calistoga (display), Lato 300/400/700 (body)
- Breakpoints: Abordagem mobile-first, flexbox para layouts

## Problemas/Peculiaridades Conhecidas
- O arquivo `index.tsx` existe, mas está vazio (TypeScript não é usado na prática)
- Produtos duplicados no array `drinks[]` (IDs 102/104 e 103/105 estão duplicados)
- Referência a `.env.local` no README, mas `GEMINI_API_KEY` não é usada no código
- Sem tratamento de erros para imagens ausentes ou dados de produto inválidos
