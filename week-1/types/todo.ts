export interface Todo {
  id: string;
  text: string;
  completed: boolean;
}

export interface CreateTodoBody {
  text: string;
}

export interface ToggleTodoBody {
  completed: boolean;
}
