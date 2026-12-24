# QShield

[Open the interactive lab](https://qshield-lab-s7.vercel.app) · [Noise benchmarks](https://qshield-lab-s7.vercel.app/#benchmark)

An interactive demonstration of quantum error correction for the 1M1B Quantum Computing Virtual Internship. Adapted from Project 23 of the Quantum Computing Projects Handbook, focusing on three-qubit repetition codes.

## Try it

1. Press **Inject error** to flip Q1. Check parity. The two helper measurements read 11 because the middle qubit disagrees with both neighbors.
2. Correct Q1 and compare the output with the input. Expand the circuit to inspect the gates.
3. Select Q0 and Q1 together. The same decoder now misidentifies Q2. Try a phase flip to see the basis change.
4. Open Benchmarks. Move the noise slider through 50%, compare observed error rates with theory and export the raw counts as CSV.

## Run locally

From the repository root, run `python -m http.server 8000 --bind 127.0.0.1 --directory public` and open http://127.0.0.1:8000. The browser loads saved Qiskit results and renders the diagrams with JavaScript and SVG. No account, quantum hardware or live Python backend is required.

To regenerate the dataset with Python 3.14, create and activate a virtual environment, then run

```sh
python -m pip install -r requirements.txt
python experiment.py
```

This overwrites public/results.json after checking both codes. Run with normal Python assertions enabled. The trials array is indexed by 8 × input bit + error mask, where bit i selects Qi. Sweep rows contain noise percentage, unprotected errors and protected errors.

## Method and results

The encoder uses two CNOT gates. The Z variant also applies H on each data wire before and after noise. Two ancillas measure adjacent parity. The circuit uses Qiskit conditional gates to apply X in the check basis for syndromes 10 (Q0), 11 (Q1) and 01 (Q2). It then reverses the CNOTs and measures Q0.

The script checks both basis inputs and all eight fault masks per code, including expected failures, with 64 shots per case. It also checks 21 independent noise settings per code against theory with a tolerance of three percentage points. Each sweep uses 8,192 shots per configuration, seed 731. The X sweep starts at |0⟩ and the Z sweep at |+⟩. Their matched channels and seed give identical counts.

At 10% noise, unprotected errors totaled 810 versus 213 with correction. The theoretical logical error rate is 3p²(1−p) + p³ because two or more faults defeat majority recovery. The 50% crossover applies only to independent matching faults with perfect gates and measurements. Basis tests do not measure arbitrary-state fidelity. Simultaneous X and Z protection and the nine-qubit Shor code are outside this implementation.

## Credits

- 1M1B Quantum Computing Projects Handbook, Project 23, pp. 123–131.
- [Qiskit](https://github.com/Qiskit/qiskit) and [Qiskit Aer](https://github.com/Qiskit/qiskit-aer).
- OpenAI Codex assisted with the implementation, testing, documentation and deployment.
