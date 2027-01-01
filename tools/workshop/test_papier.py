"""Contrôles de la tranche avant de cuire la lumière. Depuis l'atelier : python -m unittest test_papier"""
import unittest

import numpy as np

from geo import NUM, unit
from objets import coque


class Papier(unittest.TestCase):
    def setUp(self):
        x, z = np.meshgrid(np.linspace(-14.5, 14.5, 8), np.linspace(-20.5, 20.5, 11), indexing='ij')
        p = np.stack([x, -.02 * np.maximum(z - 7, 0) ** 2, z], axis=-1)
        n = unit(np.cross(np.gradient(p, axis=1), np.gradient(p, axis=0)))
        self.args = (p, n, 29, 41, .9)

    def journal(self, graine=1):
        return coque(*self.args, feuillets=np.random.default_rng(graine))

    def test_seule_la_tranche_change(self):
        simple, plie = coque(*self.args), self.journal()
        for mat in ('imprime', 'papier'):
            a, b = simple.F[simple.M == NUM[mat]], plie.F[plie.M == NUM[mat]]
            np.testing.assert_array_equal(simple.P[a], plie.P[b])
            np.testing.assert_array_equal(simple.UV[a], plie.UV[b])
        np.testing.assert_array_equal(plie.P, self.journal().P)
        self.assertFalse(np.array_equal(plie.P, self.journal(2).P))

    def test_aucun_bord_ouvert(self):
        m = self.journal()
        np.testing.assert_allclose(np.linalg.norm(m.N, axis=1), 1, atol=1e-6)
        # Le dos et les lèvres ont leurs propres UV. Réunir les sommets de même position avant de compter.
        _, ids = np.unique(m.P, axis=0, return_inverse=True)
        faces = ids.reshape(-1)[m.F]
        aretes = np.concatenate([faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]])
        _, compte = np.unique(np.sort(aretes, axis=1), axis=0, return_counts=True)
        np.testing.assert_array_equal(compte, 2)
