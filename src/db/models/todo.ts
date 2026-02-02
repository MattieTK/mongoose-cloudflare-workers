import { Schema, Connection, Model, Types } from 'mongoose';

export interface ITodo {
  _id: Types.ObjectId;
  title: string;
  completed: boolean;
  createdAt: Date;
}

const todoSchema = new Schema<ITodo>(
  {
    title: { type: String, required: true },
    completed: { type: Boolean, default: false },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export const getTodoModel = (connection: Connection): Model<ITodo> => {
  // Return existing model if already registered, otherwise create new
  if (connection.models['Todo']) {
    return connection.models['Todo'] as Model<ITodo>;
  }
  return connection.model<ITodo>('Todo', todoSchema);
};
