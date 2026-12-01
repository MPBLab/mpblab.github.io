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
anim_caption: "A deep neural network: signals flow from the inputs through hidden layers to the outputs."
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
  <figcaption><span class="fig__num">Figure 1.</span> A deep neural network of the kind the lab uses as a controller. Each pulse is a signal passing along a connection; its strength is the connection weight times the signal, and each neuron lights up when the signal reaches it. In the lab's work such networks learn control laws and Lyapunov functions that prove the controlled system is stable. The animation is computed live in your browser.</figcaption>
</figure>
