'use client';

import { Card, CardHeader, CardContent, IconButton, Box, TextField, Button, Typography, ButtonGroup,InputBase, useTheme, useMediaQuery } from '@mui/material';
import { Delete, Edit, Add } from '@mui/icons-material';
import { useState, useEffect, useRef, useMemo } from 'react';
import { dropTargetForElements, monitorForElements } from '@atlaskit/pragmatic-drag-and-drop/adapter/element-adapter';
import { TaskItem } from '@/features/tasks/ui/TaskItem';
import { useTasks } from '@/features/tasks';
import type { List, Task, UpdateListDto } from '@todo-app/shared';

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
  const { tasks, createTask, updateTask, deleteTask, toggleTask, reorderTask, resortTasks, refetch } = useTasks(list.id);

  const sortedTasks = useMemo(() => [...tasks].sort((a, b) => a.order - b.order), [tasks]);

  // Регистрируем свой refetch в глобальной карте, чтобы другие ListCard могли рефетчить этот список
  useEffect(() => {
    onRegisterTaskRefetch?.(list.id, refetch);
  }, [list.id, refetch, onRegisterTaskRefetch]);

  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(list.title);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [isAddingTask, setIsAddingTask] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const cardRef = useRef<HTMLDivElement>(null!);
  const tasksContainerRef = useRef<HTMLDivElement>(null);
  const currentDropTargetRef = useRef<HTMLElement | null>(null);
  const sortedTasksRef = useRef<Task[]>([]);
  const resortTasksRef = useRef(resortTasks);

  useEffect(() => {
    setTitle(list.title);
  }, [list.title]);

  // Держим ref в актуальном состоянии для замыкания drag-and-drop
  useEffect(() => {
    sortedTasksRef.current = sortedTasks;
  }, [sortedTasks]);

  useEffect(() => {
    resortTasksRef.current = resortTasks;
  }, [resortTasks]);

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;

    const dropTargetCleanup = dropTargetForElements({
      element: el,
      getData: () => ({ listId: list.id }),
      onDragEnter: () => {
        setIsHovered(true);
      },
      onDragLeave: () => {
        setIsHovered(false);
      },
      onDrop: async (event) => {
        setIsHovered(false);
        const data = event.source.data;
        if ('task' in data) {
          const taskData = data.task as { listId: string; taskId: string; order: number };
          const targetElement = currentDropTargetRef.current;
          const taskItem = targetElement?.closest('[data-order]') as HTMLElement | null;
          const targetOrder = taskItem ? parseInt(taskItem.dataset.order!, 10) : null;

          // Ищем предыдущую задачу через ref (актуально внутри замыкания DnD)
          let prevOrder = 0;
          if (targetOrder !== null) {
            const currentSorted = sortedTasksRef.current;
            const targetIndex = currentSorted.findIndex(t => t.order === targetOrder);
            if (targetIndex > 0) {
              prevOrder = currentSorted[targetIndex - 1].order;
            }
          }

          // Вычисляем новый order: шаг 1000 даёт запас ~10 вставок между любыми двумя задачами
          const ORDER_GAP = 1000;
          let newOrder: number;
          if (targetOrder !== null) {
            // Вставляем между prevOrder и targetOrder
            newOrder = Math.floor((prevOrder + targetOrder) / 2);
          } else {
            // В конец списка
            newOrder = tasks.length > 0
              ? Math.max(...tasks.map(t => t.order)) + ORDER_GAP
              : ORDER_GAP;
          }          

          const sourceListId = taskData.listId;
          const crossedLists = sourceListId !== list.id;
          await reorderTask(taskData.taskId, list.id, newOrder);
          // Resort целевого списка при перемещении между списками
          if (crossedLists) {
            await resortTasksRef.current();
          }
          // Resort как fallback если order уперся в низкий диапазон
          else if (newOrder < 100) {
            await resortTasksRef.current();
          }
          await refetch();
          // Обновляем исходный список (бэкенд уже сделал resort при смене listId)
          if (crossedLists) {
            onRefetchSourceList?.(sourceListId);
            onRefetch?.();
          }
        }
      },
    });

    const monitorCleanup = monitorForElements({
      onDrag: (args) => {
        const location = args.location;
        if (location.current.dropTargets[0]) {
          currentDropTargetRef.current = location.current.dropTargets[0].element as HTMLElement;
        }
      },
    });

    return () => {
      dropTargetCleanup();
      monitorCleanup();
    };
  }, [list.id, refetch, reorderTask, resortTasks, onRefetch, onRefetchSourceList]);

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
        ...(isHovered ? {
          borderColor: 'primary.main',
          boxShadow: '0px 8px 24px rgba(0, 188, 212, 0.15)',
        } : {}),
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
              <ButtonGroup  sx={{ width: '100%', alignItems:' center', height: '39px' }} variant="contained" aria-label="Basic button group">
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
          
        <Box ref={tasksContainerRef} sx={{ display: 'flex', flexDirection: 'column', gap: isMobile ? 1 : 1.5, mt: isMobile ? 1 : 1.5 }}>
          {sortedTasks.map((task) => (
            <TaskItem
              key={task.id}
              listId={list.id}
              task={task}
              onToggle={(completed) => toggleTask(task.id, completed)}
              onUpdate={(title, description) => updateTask(task.id, { title, description })}
              onDelete={() => deleteTask(task.id)}
            />
          ))}

          
        </Box>
      </CardContent>
    </Card>
  );
};
