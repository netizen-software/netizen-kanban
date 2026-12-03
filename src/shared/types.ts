export interface Column {
  id: string;
  title: string;
  cards: Card[];
}

export interface Card {
  id: string;
  title: string;
  description: string;
  labelIds: string[];
}

export interface CardLabel {
  id: string;
  name: string;
  color: string;
}

export interface BoardState {
  columns: Column[];
  labels: CardLabel[];
}
