---
title: Control and machine learning
order: 5
field: other
summary: >-
  Stability and control of nonlinear and fractional-order systems, combining
  Lyapunov theory and optimisation with deep neural networks.
equation: 'V(x) > 0, \qquad \dot V(x) = \nabla V(x)\cdot f(x) < 0 \quad (x \neq 0)'
equation_name: Lyapunov conditions for asymptotic stability
points:
  - Neural Lyapunov functions for variable fractional-order systems
  - Nonlinear model predictive control with deep networks and LMI constraints
  - Secured state estimation and tracking control under deception attacks
blurb: >-
  Keeping nonlinear and fractional-order systems stable using Lyapunov theory and neural networks.
anim_caption: "Three scenes from the lab's papers: a neural network proving where a system is safe, predictive control within limits, and secure estimation under a cyber-attack."
---

Many engineered and natural systems are nonlinear and have memory. Keeping
them stable, or steering them to a target, needs control laws with
guarantees. We combine classical stability theory with machine learning to
design such controllers.

## What we study

- **Neural Lyapunov control.** Using deep neural networks to find Lyapunov
  functions and stabilising controllers for systems of variable fractional order.
- **Model predictive control.** Nonlinear model predictive control in which a
  neural network is trained under linear matrix inequality (LMI) constraints.
- **Secure estimation and tracking.** State estimation and tracking control for
  periodic piecewise polynomial systems subject to deception attacks over a
  finite horizon.

## Stability in one line

A system $$\dot x = f(x)$$ is asymptotically stable at $$x = 0$$ if there is a
function $$V$$ that is positive away from the origin and decreases along every
trajectory:

$$
V(x) > 0, \qquad \dot V(x) = \nabla V(x)\cdot f(x) < 0 \quad (x \neq 0).
$$

Finding such a $$V$$ is hard for complex systems; neural networks can learn it.

<figure class="fig">
  <div class="fig__anim" aria-hidden="true"><canvas data-anim="control-systems"></canvas></div>
  <figcaption><span class="fig__num">Figure 1.</span> The lab's control work in three scenes. (1) Neural Lyapunov control: as a neural network trains, the region it can prove safe (shaded) grows towards the true region of attraction (dashed); trajectories inside it settle at the equilibrium. (2) Model predictive control: at every moment the controller predicts several possible futures over a horizon, rejects plans that would break a constraint (red) and follows the best one (gold); the lab uses deep networks with LMI constraints to do this fast. (3) Secure state estimation: an attacker injects false sensor readings into a periodic system whose period is split into polynomial pieces; a naive estimate is fooled, while a secure estimator stays on the true state. The animation is computed live in your browser.</figcaption>
</figure>
