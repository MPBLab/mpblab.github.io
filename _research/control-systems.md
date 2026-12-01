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
anim_caption: "Controlled trajectories settle to equilibrium across Lyapunov level sets."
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
  <img class="fig__img" src="{{ '/assets/img/pubs/topic-control-systems.webp' | relative_url }}" alt="Phase portrait of a damped, controlled pendulum: trajectories spiral down the level sets of a Lyapunov function to the stable rest points" width="800" height="500">
  <figcaption><span class="fig__num">Figure 1.</span> Phase portrait of a pendulum with damping control, $\dot\theta = \omega$, $\dot\omega = -\sin\theta - k\omega$. Every trajectory (light lines) flows down the level sets of the Lyapunov function $V = 1 - \cos\theta + \tfrac12\omega^2$ (shaded bands) to a stable rest point (gold).</figcaption>
</figure>
