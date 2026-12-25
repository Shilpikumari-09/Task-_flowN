import { Router } from 'express';
import * as controller from '../controllers/tasks.js';
import { authenticate } from '../middleware/auth.js';
import { statusBody, taskBody, taskId, validate } from '../middleware/validate.js';

export const taskRoutes = Router();
taskRoutes.use(authenticate);
taskRoutes.get('/', controller.list);
taskRoutes.post('/', validate(taskBody), controller.create);
taskRoutes.param('id', taskId);
taskRoutes.get('/:id', controller.read);
taskRoutes.put('/:id', validate(taskBody), controller.update);
taskRoutes.patch('/:id/status', validate(statusBody), controller.update);
taskRoutes.delete('/:id', controller.remove);
