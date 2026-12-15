'use client';

import { Card, CardHeader, CardContent, IconButton, Box, TextField, Button, Typography, ButtonGroup, InputBase, useTheme, useMediaQuery } from '@mui/material';
import { Delete, Edit } from '@mui/icons-material';
import { useState, useEffect, useRef, useMemo } from 'react';
import Sortable from 'sortablejs';
import { ReactSortable } from "react-sortablejs";
import { TaskItem } from '@/features/tasks/ui/TaskItem';
import { useTasks } from '@/features/tasks';
import type { List, UpdateListDto } from '@todo-app/shared';

interface ListCardProps {
  list: List;
  onUpdateList: (listId: string, dto: UpdateListDto) => void;
  onDeleteList: (listId: string) => void;
  onRefetch?: () => void;
  onRefetchSourceList?: (listId: string) => void;
  onRegisterTaskRefetch?: (listId: string, refetchFn: () => Promise<void>) => void;
}

export const ListCard = ({ list, onUpdateList, onDeleteList, onRefetch, onRefetchSourceList, onRegisterTaskRefetch }: ListCardProps) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const { tasks, createTask, updateTask, deleteTask, toggleTask, reorderTask, resortTasks, refetch, setTasks } = useTasks(list.id);

  const sortedTasks = useMemo(() => [...tasks].sort((a, b) => a.order - b.order), [tasks]);

  // Регистрируем свой refetch в глобальной карте, чтобы другие ListCard могли рефетчить этот список
  useEffect(() => {
    onRegisterTaskRefetch?.(list.id, refetch);
  }, [list.id, refetch, onRegisterTaskRefetch, onRefetch]);

  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(list.title);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [isAddingTask, setIsAddingTask] = useState(false);

  const cardRef = useRef<HTMLDivElement>(null!);
  const tasksContainerRef = useRef<HTMLDivElement>(null);
  const resortTasksRef = useRef(resortTasks);

  useEffect(() => {
    setTitle(list.title);
  }, [list.title]);

  useEffect(() => {
    resortTasksRef.current = resortTasks;
  }, [resortTasks]);


  const handleEnd = async (evt: Sortable.SortableEvent) => {

    let isResort = false;
    const taskId = evt.item.dataset.taskId;
    if (!taskId) return;

    // The task is already in the DOM at its new position
    const targetContainer = evt.to.parentNode as HTMLElement;

    const targetListId = targetContainer.dataset.listId || list.id;

    const children = [...targetContainer.children[0].children] as HTMLElement[];
    const taskEl = evt.item;
    
    if (!taskEl) return;

    const insertIndex = evt.newIndex;
    if (insertIndex == null) return;
    const ORDER_GAP = 1000;
    let newOrder: number;
    
    // Find real siblings (exclude the dragged element itself)
    const prevSibling = children.slice(insertIndex - 1, insertIndex)[0] ?? null;
    const nextSibling = children.slice(insertIndex, insertIndex + 1)[0] ?? null;

    if (!prevSibling && !nextSibling) {      
      newOrder = ORDER_GAP;
    } else if (insertIndex == 0) { 
      const rightOrder = children[0].dataset.order
        ? parseInt(children[0].dataset.order, 10)
        : ORDER_GAP;
      // Если rightOrder слишком мал, деление даст значение ~1 — нужен ресорт      
      if (rightOrder <= ORDER_GAP / 10) {        
        isResort = true;
      }        
      newOrder = Math.max(1, Math.floor(rightOrder / 2));
    } else if (!nextSibling) {
      const leftOrder = prevSibling?.dataset.order
        ? parseInt(prevSibling.dataset.order ?? '0', 10)
        : 0;
      newOrder = leftOrder + ORDER_GAP;
    } else {
      
      const prevOrder = parseInt(prevSibling.dataset.order ?? '0', 10);
      const nextOrder = parseInt(nextSibling.dataset.order ?? '0', 10);
      newOrder = Math.floor((prevOrder + nextOrder) / 2);      
    }
    
    taskEl.setAttribute("data-order", newOrder.toString())
    await reorderTask(taskId, targetListId, newOrder);

    if (isResort) {
      console.log(isResort); 
      await resortTasks(targetListId);
      await refetch();
    }
    
    onRefetchSourceList?.(targetListId);    
  };

  const handleSaveTitle = () => {
    if (title.trim() && title !== list.title) {
      onUpdateList(list.id, { title: title.trim() });
    }
    setIsEditing(false);
  };

  const handleAddTask = async () => {
    if (newTaskTitle.trim()) {
      await createTask({ title: newTaskTitle.trim(), listId: list.id });
      setNewTaskTitle('');
      setIsAddingTask(false);
    }
  };

  const completedCount = tasks.filter(t => t.completed).length;
  const totalCount = tasks.length;
  const progress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  return (
    <Card
      ref={cardRef}
      sx={{
        minWidth: isMobile ? 280 : 320,
        maxWidth: isMobile ? 340 : 370,
        width: isMobile ? 'calc(100vw - 48px)' : undefined,
        height: 'fit-content',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'background.paper',
        transition: 'all 0.2s ease',
        border: '2px solid transparent',
        '&:hover': {
          boxShadow: '0px 8px 24px rgba(0, 0, 0, 0.1)',
        },
      }}
    >
      <CardHeader
        title={
          isEditing ? (
            <TextField
              size="small"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={handleSaveTitle}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSaveTitle();
                if (e.key === 'Escape') setIsEditing(false);
              }}
              autoFocus
              fullWidth
            />
          ) : (
            <Typography variant="h6" sx={{ fontWeight: 700, fontSize: isMobile ? '1rem' : '1.125rem' }}>
              {list.title}
            </Typography>
          )
        }
        action={
          <Box>
            <IconButton size="small" onClick={() => setIsEditing(true)} sx={{ color: 'text.secondary' }}>
              <Edit fontSize="small" />
            </IconButton>
            <IconButton size="small" onClick={() => onDeleteList(list.id)} sx={{ color: 'text.secondary' }}>
              <Delete fontSize="small" />
            </IconButton>
          </Box>
        }
        sx={{ pb: 1.5 }}
      />

      {totalCount > 0 && (
        <Box sx={{ px: isMobile ? 1.5 : 2, pb: isMobile ? 1.5 : 2 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 500 }}>
              Прогресс
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
              {completedCount}/{totalCount}
            </Typography>
          </Box>
          <Box
            sx={{
              width: '100%',
              height: 6,
              bgcolor: 'divider',
              borderRadius: 3,
              overflow: 'hidden',
            }}
          >
            <Box
              sx={{
                width: `${progress}%`,
                height: '100%',
                background: (theme) => theme.palette.background.progress,
                transition: 'width 0.3s ease',
              }}
            />
          </Box>
        </Box>
      )}

      <CardContent sx={{ flexGrow: 1, pt: 0 }}>

        <Box sx={{ display: 'flex', flexDirection: 'row', gap: 0, mt: 1 }}>
          <ButtonGroup sx={{ width: '100%', alignItems: ' center', height: '39px' }} variant="contained" aria-label="Basic button group">
            <InputBase
              size="small"
              placeholder="Добавить задачу"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAddTask();
                if (e.key === 'Escape') setIsAddingTask(false);
              }}
              autoFocus
              fullWidth
            />
            <Box>
              <Button size="small" onClick={handleAddTask} variant="contained" sx={{ fontWeight: 600 }}>
                +
              </Button>
            </Box>
          </ButtonGroup>

        </Box>

        <Box ref={tasksContainerRef} data-list-id={list.id}>
          <ReactSortable list={sortedTasks} setList={setTasks} group="lists" onEnd={handleEnd} style={{display: 'flex', flexDirection: 'column', gap: isMobile ? '0.5em' : '1em', marginTop: isMobile ? '0.5em' : '1em'}}>
            {sortedTasks.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                onToggle={(completed) => toggleTask(task.id, completed)}
                onUpdate={(title, description) => updateTask(task.id, { title, description })}
                onDelete={() => deleteTask(task.id)}
              />
            ))}

          </ReactSortable>
        </Box>

      </CardContent>
    </Card>
  );
};
