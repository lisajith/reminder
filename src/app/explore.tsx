import { Check, Circle, ListTodo, Plus, Trash2 } from "lucide-react-native";
import { useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

type Task = {
  id: number;
  title: string;
  priority: "High" | "Medium" | "Low";
  done: boolean;
};

const initialTasks: Task[] = [
  { id: 1, title: "Finish project assignment", priority: "High", done: false },
  { id: 2, title: "Study for 30 minutes", priority: "Medium", done: false },
  { id: 3, title: "Go for a little walk", priority: "Low", done: true },
  { id: 4, title: "Organize my workspace", priority: "Medium", done: false },
  { id: 5, title: "Read 10 pages", priority: "Low", done: true },
];

type Filter = "All" | "Pending" | "Completed";

export default function TasksScreen() {
  const [tasks, setTasks] = useState(initialTasks);
  const [filter, setFilter] = useState<Filter>("All");
  const [showInput, setShowInput] = useState(false);
  const [newTask, setNewTask] = useState("");

  const completed = tasks.filter((task) => task.done).length;

  const filteredTasks = tasks.filter((task) => {
    if (filter === "Pending") return !task.done;
    if (filter === "Completed") return task.done;
    return true;
  });

  function toggleTask(id: number) {
    setTasks((current) =>
      current.map((task) =>
        task.id === id ? { ...task, done: !task.done } : task,
      ),
    );
  }

  function deleteTask(id: number) {
    Alert.alert("Delete task?", "This task will be removed.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () =>
          setTasks((current) => current.filter((task) => task.id !== id)),
      },
    ]);
  }

  function addTask() {
    const title = newTask.trim();

    if (!title) {
      Alert.alert("Add a task", "Please enter a task name.");
      return;
    }

    setTasks((current) => [
      {
        id: Date.now(),
        title,
        priority: "Medium",
        done: false,
      },
      ...current,
    ]);

    setNewTask("");
    setShowInput(false);
    setFilter("All");
  }

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.greeting}>YOUR PERSONAL SPACE ✨</Text>
          <Text style={styles.heading}>My Tasks 📝</Text>
          <Text style={styles.subtitle}>Small steps lead to big things.</Text>
        </View>

        <View style={styles.summaryCard}>
          <View>
            <Text style={styles.summaryLabel}>YOUR PROGRESS</Text>
            <Text style={styles.summaryNumber}>
              {completed} / {tasks.length}
            </Text>
            <Text style={styles.summaryCaption}>Tasks completed 💜</Text>
          </View>

          <View style={styles.summaryIcon}>
            <ListTodo color="#8052B5" size={29} />
          </View>
        </View>

        <View style={styles.filterRow}>
          {(["All", "Pending", "Completed"] as Filter[]).map((item) => (
            <TouchableOpacity
              key={item}
              onPress={() => setFilter(item)}
              style={[
                styles.filterButton,
                filter === item && styles.activeFilter,
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  filter === item && styles.activeFilterText,
                ]}
              >
                {item}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            {filter} tasks ({filteredTasks.length})
          </Text>

          <TouchableOpacity
            style={styles.addButton}
            onPress={() => setShowInput((value) => !value)}
          >
            <Plus color="#FFFFFF" size={22} />
          </TouchableOpacity>
        </View>

        {showInput && (
          <View style={styles.inputCard}>
            <TextInput
              style={styles.input}
              placeholder="Enter your new task..."
              placeholderTextColor="#A69BAF"
              value={newTask}
              onChangeText={setNewTask}
              onSubmitEditing={addTask}
              returnKeyType="done"
            />

            <TouchableOpacity style={styles.saveButton} onPress={addTask}>
              <Text style={styles.saveText}>Add task</Text>
            </TouchableOpacity>
          </View>
        )}

        {filteredTasks.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyEmoji}>🌷</Text>
            <Text style={styles.emptyTitle}>Nothing here yet!</Text>
            <Text style={styles.emptySubtitle}>
              Enjoy the moment or add a new task.
            </Text>
          </View>
        ) : (
          filteredTasks.map((task) => (
            <View style={styles.taskCard} key={task.id}>
              <TouchableOpacity
                style={styles.checkButton}
                onPress={() => toggleTask(task.id)}
              >
                {task.done ? (
                  <View style={styles.checkedCircle}>
                    <Check color="#FFFFFF" size={14} />
                  </View>
                ) : (
                  <Circle color="#C9B3DB" size={23} />
                )}
              </TouchableOpacity>

              <View style={styles.taskInfo}>
                <Text
                  style={[styles.taskTitle, task.done && styles.completedTitle]}
                >
                  {task.title}
                </Text>

                <View style={styles.taskMeta}>
                  <View
                    style={[
                      styles.priorityDot,
                      task.priority === "High" && styles.highDot,
                      task.priority === "Medium" && styles.mediumDot,
                      task.priority === "Low" && styles.lowDot,
                    ]}
                  />
                  <Text style={styles.priorityText}>
                    {task.priority} priority
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => deleteTask(task.id)}
              >
                <Trash2 color="#C5AFCF" size={18} />
              </TouchableOpacity>
            </View>
          ))
        )}

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            You're doing better than you think. 💗
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFF9FD",
    paddingTop: 58,
    paddingHorizontal: 22,
  },
  header: {
    marginBottom: 25,
  },
  greeting: {
    color: "#A879D8",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.5,
  },
  heading: {
    color: "#30243B",
    fontSize: 30,
    fontWeight: "800",
    marginTop: 8,
  },
  subtitle: {
    color: "#A69BAF",
    fontSize: 14,
    marginTop: 5,
  },
  summaryCard: {
    backgroundColor: "#F1DDF6",
    borderRadius: 23,
    padding: 22,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 25,
  },
  summaryLabel: {
    color: "#8052B5",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
  summaryNumber: {
    color: "#30243B",
    fontSize: 29,
    fontWeight: "800",
    marginTop: 7,
  },
  summaryCaption: {
    color: "#8052B5",
    fontSize: 12,
    marginTop: 3,
  },
  summaryIcon: {
    width: 55,
    height: 55,
    borderRadius: 19,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  filterRow: {
    flexDirection: "row",
    gap: 9,
    marginBottom: 25,
  },
  filterButton: {
    paddingVertical: 11,
    paddingHorizontal: 17,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#F0E6F2",
  },
  activeFilter: {
    backgroundColor: "#A879D8",
    borderColor: "#A879D8",
  },
  filterText: {
    color: "#A69BAF",
    fontSize: 12,
    fontWeight: "700",
  },
  activeFilterText: {
    color: "#FFFFFF",
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  sectionTitle: {
    color: "#30243B",
    fontSize: 19,
    fontWeight: "800",
  },
  addButton: {
    backgroundColor: "#A879D8",
    width: 42,
    height: 42,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  inputCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 14,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#F0E6F2",
  },
  input: {
    color: "#30243B",
    fontSize: 14,
    paddingVertical: 10,
  },
  saveButton: {
    backgroundColor: "#A879D8",
    padding: 12,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 8,
  },
  saveText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  taskCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 19,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#F0E6F2",
  },
  checkButton: {
    justifyContent: "center",
    alignItems: "center",
    paddingRight: 4,
  },
  checkedCircle: {
    width: 23,
    height: 23,
    borderRadius: 9,
    backgroundColor: "#A879D8",
    justifyContent: "center",
    alignItems: "center",
  },
  taskInfo: {
    flex: 1,
    marginLeft: 12,
  },
  taskTitle: {
    color: "#30243B",
    fontSize: 13,
    fontWeight: "700",
  },
  completedTitle: {
    textDecorationLine: "line-through",
    color: "#B6AABB",
  },
  taskMeta: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 7,
    gap: 6,
  },
  priorityDot: {
    width: 7,
    height: 7,
    borderRadius: 5,
  },
  highDot: {
    backgroundColor: "#E98A9C",
  },
  mediumDot: {
    backgroundColor: "#E8B86C",
  },
  lowDot: {
    backgroundColor: "#82C9A7",
  },
  priorityText: {
    color: "#A69BAF",
    fontSize: 10,
  },
  deleteButton: {
    padding: 7,
  },
  emptyCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 30,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#F0E6F2",
  },
  emptyEmoji: {
    fontSize: 30,
  },
  emptyTitle: {
    color: "#30243B",
    fontWeight: "800",
    fontSize: 17,
    marginTop: 10,
  },
  emptySubtitle: {
    color: "#A69BAF",
    fontSize: 12,
    marginTop: 6,
    textAlign: "center",
  },
  footer: {
    backgroundColor: "#F5EAF8",
    borderRadius: 18,
    padding: 18,
    marginTop: 15,
    marginBottom: 35,
  },
  footerText: {
    color: "#8052B5",
    fontWeight: "600",
    textAlign: "center",
    fontSize: 13,
  },
});
