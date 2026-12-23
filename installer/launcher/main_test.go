package main

import "testing"

func TestNewestCapability(t *testing.T) {
	for in, want := range map[string]float64{
		"8.9\r\n":         8.9,
		"8.6\r\n12.0\r\n": 12,
		"[N/A]\r\n":       0,
		"":                0,
	} {
		if got := newestCapability(in); got != want {
			t.Errorf("newestCapability(%q) = %v, want %v", in, got, want)
		}
	}
}
