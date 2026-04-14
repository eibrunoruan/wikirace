// Curated article pairs by difficulty level
// Each pair has { start, target } with titles for both languages

const pairs = {
  // 🟢 Mais Fácil que tirar Leite de Criança — same category/theme
  easy: {
    pt: [
      { start: 'Gato', target: 'Leão' },
      { start: 'Brasil', target: 'Argentina' },
      { start: 'Guitarra', target: 'Piano' },
      { start: 'Sol', target: 'Lua' },
      { start: 'Futebol', target: 'Copa do Mundo FIFA' },
      { start: 'Cachorro', target: 'Lobo' },
      { start: 'Oceano Atlântico', target: 'Oceano Pacífico' },
      { start: 'Maçã', target: 'Banana' },
      { start: 'São Paulo', target: 'Rio de Janeiro' },
      { start: 'Facebook', target: 'Instagram' },
      { start: 'Michael Jackson', target: 'Madonna' },
      { start: 'Pizza', target: 'Hambúrguer' },
    ],
    en: [
      { start: 'Cat', target: 'Lion' },
      { start: 'Brazil', target: 'Argentina' },
      { start: 'Guitar', target: 'Piano' },
      { start: 'Sun', target: 'Moon' },
      { start: 'Association football', target: 'FIFA World Cup' },
      { start: 'Dog', target: 'Wolf' },
      { start: 'Atlantic Ocean', target: 'Pacific Ocean' },
      { start: 'Apple', target: 'Banana' },
      { start: 'New York City', target: 'Los Angeles' },
      { start: 'Facebook', target: 'Instagram' },
      { start: 'Michael Jackson', target: 'Madonna' },
      { start: 'Pizza', target: 'Hamburger' },
    ],
  },

  // 🟡 Mamão com Açúcar — related but different areas
  medium: {
    pt: [
      { start: 'Brasil', target: 'Carnaval' },
      { start: 'Leonardo da Vinci', target: 'Mona Lisa' },
      { start: 'Japão', target: 'Samurai' },
      { start: 'Albert Einstein', target: 'Bomba atômica' },
      { start: 'Amazônia', target: 'Desmatamento' },
      { start: 'Roma', target: 'Coliseu' },
      { start: 'Computador', target: 'Internet' },
      { start: 'Água', target: 'Oceano' },
      { start: 'Dinossauro', target: 'Fóssil' },
      { start: 'Chocolate', target: 'Cacau' },
      { start: 'Egito', target: 'Pirâmide' },
      { start: 'Michael Jordan', target: 'NBA' },
    ],
    en: [
      { start: 'Brazil', target: 'Carnival' },
      { start: 'Leonardo da Vinci', target: 'Mona Lisa' },
      { start: 'Japan', target: 'Samurai' },
      { start: 'Albert Einstein', target: 'Atomic bomb' },
      { start: 'Amazon rainforest', target: 'Deforestation' },
      { start: 'Rome', target: 'Colosseum' },
      { start: 'Computer', target: 'Internet' },
      { start: 'Water', target: 'Ocean' },
      { start: 'Dinosaur', target: 'Fossil' },
      { start: 'Chocolate', target: 'Cocoa bean' },
      { start: 'Egypt', target: 'Egyptian pyramids' },
      { start: 'Michael Jordan', target: 'National Basketball Association' },
    ],
  },

  // 🔴 Difícil — different domains
  hard: {
    pt: [
      { start: 'Matemática', target: 'Futebol' },
      { start: 'Macaco', target: 'Revolução Francesa' },
      { start: 'Pizza', target: 'Lua' },
      { start: 'Guitarra', target: 'Oceano Pacífico' },
      { start: 'Shakespeare', target: 'Fórmula 1' },
      { start: 'Café', target: 'Antártida' },
      { start: 'Elefante', target: 'Filosofia' },
      { start: 'Fotografia', target: 'Vulcão' },
      { start: 'Hip hop', target: 'Egito Antigo' },
      { start: 'Smartphone', target: 'Baleia' },
      { start: 'Xadrez', target: 'Amazonas' },
      { start: 'Netflix', target: 'Idade Média' },
    ],
    en: [
      { start: 'Mathematics', target: 'Association football' },
      { start: 'Monkey', target: 'French Revolution' },
      { start: 'Pizza', target: 'Moon' },
      { start: 'Guitar', target: 'Pacific Ocean' },
      { start: 'William Shakespeare', target: 'Formula One' },
      { start: 'Coffee', target: 'Antarctica' },
      { start: 'Elephant', target: 'Philosophy' },
      { start: 'Photography', target: 'Volcano' },
      { start: 'Hip hop', target: 'Ancient Egypt' },
      { start: 'Smartphone', target: 'Whale' },
      { start: 'Chess', target: 'Amazon River' },
      { start: 'Netflix', target: 'Middle Ages' },
    ],
  },

  // 💀 Escapar do Epstein (Na ilha) — completely random, unrelated
  impossible: {
    pt: [
      { start: 'Termodinâmica', target: 'K-pop' },
      { start: 'Plâncton', target: 'Heavy metal' },
      { start: 'Topologia', target: 'Culinária do Japão' },
      { start: 'Tectônica de placas', target: 'League of Legends' },
      { start: 'Fungo', target: 'Estação Espacial Internacional' },
      { start: 'Cálculo', target: 'Reggaeton' },
      { start: 'Mitocôndria', target: 'Copa Libertadores da América' },
      { start: 'Teoria das cordas', target: 'Samba' },
      { start: 'Bactéria', target: 'Olimpíadas' },
      { start: 'Equação de Schrödinger', target: 'Carnaval' },
      { start: 'Tabela periódica', target: 'Anime' },
      { start: 'Fotossíntese', target: 'Bitcoin' },
    ],
    en: [
      { start: 'Thermodynamics', target: 'K-pop' },
      { start: 'Plankton', target: 'Heavy metal music' },
      { start: 'Topology', target: 'Japanese cuisine' },
      { start: 'Plate tectonics', target: 'League of Legends' },
      { start: 'Fungus', target: 'International Space Station' },
      { start: 'Calculus', target: 'Reggaeton' },
      { start: 'Mitochondrion', target: 'Copa Libertadores' },
      { start: 'String theory', target: 'Samba' },
      { start: 'Bacteria', target: 'Olympic Games' },
      { start: 'Schrödinger equation', target: 'Carnival' },
      { start: 'Periodic table', target: 'Anime' },
      { start: 'Photosynthesis', target: 'Bitcoin' },
    ],
  },
};

/**
 * Get a random pair for a given difficulty and language
 * @param {'easy'|'medium'|'hard'|'impossible'} difficulty
 * @param {'en'|'pt'} language
 * @returns {{ start: string, target: string }}
 */
function getRandomPair(difficulty, language) {
  const langPairs = pairs[difficulty]?.[language];
  if (!langPairs || langPairs.length === 0) {
    throw new Error(`No pairs found for difficulty="${difficulty}" language="${language}"`);
  }
  const index = Math.floor(Math.random() * langPairs.length);
  return langPairs[index];
}

module.exports = { pairs, getRandomPair };
