const { useState } = React;

const API_BASE =
  "https://glorious-fiesta-4j9pp4r4v795c7579-5005.app.github.dev";

function App() {
  const [tab, setTab] = useState("solve");
  return (
    <div className="container">
      <h1>AI Math Tutor</h1>
      <nav className="nav">
        <button onClick={() => setTab("solve")} className={tab === "solve" ? "active" : ""}>Solve Question</button>
        <button onClick={() => setTab("practice")} className={tab === "practice" ? "active" : ""}>Practice</button>
        <button onClick={() => setTab("notes")} className={tab === "notes" ? "active" : ""}>Notes</button>
      </nav>

      <main>
        {tab === "solve" && <Solve />}
        {tab === "practice" && <Practice />}
        {tab === "notes" && <Notes />}
      </main>
    </div>
  );
}

function Solve() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSolve() {
    if (!question.trim()) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/solve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question })
      });
      const data = await res.json();
      setAnswer(data.answer || JSON.stringify(data));
    } catch (e) {
      setAnswer("Error contacting server: " + e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <h2>Solve Question</h2>
      <textarea value={question} onChange={e => setQuestion(e.target.value)} placeholder="Type a math problem..." />
      <div style={{display: 'flex', gap: 10}}>
        <button onClick={handleSolve} disabled={loading}>{loading ? 'Solving...' : 'Solve'}</button>
        <button onClick={() => { setQuestion(''); setAnswer(''); }}>Clear</button>
      </div>

      <pre className="card" style={{whiteSpace:'pre-wrap'}}>{answer}</pre>
    </div>
  );
}

function Practice() {
  const [topic, setTopic] = useState("");
  const [count, setCount] = useState(5);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);

  async function generate() {
    if (!topic.trim()) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, count })
      });
      const data = await res.json();
      if (data.questions) {
        // attach UI state for each question
        setQuestions(data.questions.map(q => ({ ...q, student: '', steps: null, loadingSteps: false })));
      } else {
        alert('Server returned unexpected response: ' + JSON.stringify(data));
      }
    } catch (e) {
      alert('Error: ' + e.message);
    } finally {
      setLoading(false);
    }
  }

  async function submitAnswer(i) {
    const q = questions[i];
    const student = (q.student || '').trim();
    const correct = (q.answer || '').trim();
    if (student === correct) {
      alert('Correct!');
    } else {
      alert(`Wrong! Correct answer: ${correct}`);
      const notes = JSON.parse(localStorage.getItem('wrongQuestions') || '[]');
      notes.push({ question: q.question, answer: correct });
      localStorage.setItem('wrongQuestions', JSON.stringify(notes));
    }
  }

  async function fetchSteps(i) {
    const q = questions[i];
    if (!q) return;
    const updated = [...questions];
    updated[i].loadingSteps = true;
    setQuestions(updated);
    try {
      const res = await fetch(`${API_BASE}/solve`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: q.question })
      });
      const data = await res.json();
      updated[i].steps = data.answer || JSON.stringify(data);
      setQuestions(updated);
    } catch (e) {
      updated[i].steps = 'Error fetching steps: ' + e.message;
      setQuestions(updated);
    } finally {
      updated[i].loadingSteps = false;
      setQuestions(updated);
    }
  }

  return (
    <div>
      <h2>Practice Mode</h2>
      <input value={topic} onChange={e => setTopic(e.target.value)} placeholder="Example: Algebra" />
      <div style={{display:'flex', gap:8}}>
        <input type="number" min={1} max={20} value={count} onChange={e => setCount(Number(e.target.value))} style={{width:80}} />
        <button onClick={generate} disabled={loading}>{loading ? 'Generating...' : 'Generate'}</button>
        <button onClick={() => { setQuestions([]); localStorage.removeItem('wrongQuestions'); }}>Clear Notes & Questions</button>
      </div>

      <div id="questions">
        {questions.map((q, idx) => (
          <div className="card" key={idx} style={{marginTop:10}}>
            <p><b>Q{idx+1}:</b> {q.question}</p>
            <div style={{display:'flex', gap:8}}>
              <input placeholder="Answer" value={q.student} onChange={e => { const copy=[...questions]; copy[idx].student=e.target.value; setQuestions(copy); }} />
              <button onClick={() => submitAnswer(idx)}>Submit</button>
              <button onClick={() => fetchSteps(idx)}>{q.loadingSteps ? '...' : 'Show Steps'}</button>
            </div>
            {q.steps && <pre style={{marginTop:10, whiteSpace:'pre-wrap'}}>{q.steps}</pre>}
          </div>
        ))}
      </div>
    </div>
  );
}

function Notes() {
  const [notes, setNotes] = useState(() => JSON.parse(localStorage.getItem('wrongQuestions') || '[]'));

  function removeNote(i) {
    const copy = [...notes];
    copy.splice(i,1);
    setNotes(copy);
    localStorage.setItem('wrongQuestions', JSON.stringify(copy));
  }

  if (notes.length === 0) return <div><h2>Questions You Missed</h2><p>No notes yet.</p></div>;

  return (
    <div>
      <h2>Questions You Missed</h2>
      {notes.map((n, i) => (
        <div className="card" key={i} style={{marginTop:10}}>
          <p><b>Question:</b> {n.question}</p>
          <p><b>Answer:</b> {n.answer}</p>
          <button onClick={() => removeNote(i)}>Remove</button>
        </div>
      ))}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
