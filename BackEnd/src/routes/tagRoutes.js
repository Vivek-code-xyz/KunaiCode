import express from 'express';
import { getTags, createTag, updateTag, deleteTag } from '../Controllers/tagController.js';
import VarifyTokenMW from '../middleware/validateToken.js';

export const tagRouter = express.Router();

tagRouter.get('/', getTags);
tagRouter.post('/', VarifyTokenMW, createTag);
tagRouter.put('/:id', VarifyTokenMW, updateTag);
tagRouter.delete('/:id', VarifyTokenMW, deleteTag);
