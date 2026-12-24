"""Rebuild the lab's syndrome table and independent-noise benchmarks."""
from pathlib import Path
import json
from qiskit import QuantumCircuit, QuantumRegister, ClassicalRegister, transpile
from qiskit_aer import AerSimulator
from qiskit_aer.noise import pauli_error

SHOTS = 8192
BACKEND = AerSimulator(method="stabilizer", max_parallel_threads=4)


def circuit(mode, mask=0, p=None, protected=True, one=False):
    """Read out in the code basis. Phase inputs are |+> and |->."""
    n = 3 if protected else 1
    q = QuantumRegister(n + (2 if protected else 0), "q")
    s, result = ClassicalRegister(2, "s"), ClassicalRegister(1, "out")
    qc = QuantumCircuit(q, s, result)
    if one:
        qc.x(0)
    if protected:
        qc.cx(0, 1)
        qc.cx(0, 2)
    if mode == "Z":
        qc.h(range(n))
    qc.barrier()
    for i in range(n):
        if p is not None:
            channel = pauli_error([(mode, p), ("I", 1-p)])
            qc.append(channel.to_instruction(), [i])
        elif mask & (1 << i):
            getattr(qc, mode.lower())(i)
    qc.barrier()
    if mode == "Z":
        qc.h(range(n))
    if protected:
        # Display s[1] first so that 10 points to q0.
        for i in (0, 1):
            qc.cx(i, 3+i)
            qc.cx(i+1, 3+i)
            qc.measure(3+i, s[1-i])
        for target, code in enumerate((2, 3, 1)):
            with qc.if_test((s, code)):
                qc.x(target)
        qc.cx(0, 2)
        qc.cx(0, 1)
    qc.measure(0, result[0])
    return qc


def run(circuits, shots):
    compiled = transpile(circuits, BACKEND, optimization_level=0, num_processes=1)
    return BACKEND.run(compiled, shots=shots, seed_simulator=731).result().get_counts()


def main():
    data = dict(shots=SHOTS, trials={}, sweep={})
    for mode in "XZ":
        cases = [(one, mask) for one in range(2) for mask in range(8)]
        counts = run([circuit(mode, mask, one=one) for one, mask in cases], 64)
        trials = []
        for (one, mask), values in zip(cases, counts):
            (key, count), = values.items()
            out, syndrome = key.split()
            a, b, c = [(mask >> i) & 1 for i in range(3)]
            assert count == 64 and syndrome == f"{a^b}{b^c}"
            assert int(out) == one ^ int(mask.bit_count() >= 2)
            trials.append(dict(out=int(out), syndrome=syndrome))
        data["trials"][mode] = trials
        rates = list(range(0, 101, 5))
        counts = run([circuit(mode, p=i/100, protected=t)
                      for i in rates for t in (False, True)], SHOTS)
        rows = []
        for i, rate in enumerate(rates):
            p = rate / 100
            errors = [sum(v for k, v in d.items() if k.startswith("1"))
                      for d in counts[2*i:2*i+2]]
            for value, expected in zip(errors, (p, 3*p*p-2*p**3)):
                assert abs(value/SHOTS - expected) < 0.03
            rows.append([rate, *errors])
        data["sweep"][mode] = rows
        print(mode, "16 cases verified. At 10%:", rows[2])
    (Path(__file__).parent / "public" / "results.json").write_text(json.dumps(data, indent=2)+"\n")


if __name__ == "__main__":
    main()

