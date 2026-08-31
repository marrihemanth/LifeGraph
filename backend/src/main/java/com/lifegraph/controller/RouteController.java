package com.lifegraph.controller;

import com.lifegraph.model.TransitRoute;
import com.lifegraph.service.RouteService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/route")
public class RouteController {

    private final RouteService routeService;

    public RouteController(RouteService routeService) {
        this.routeService = routeService;
    }

    /**
     * GET /api/route?from=1&to=4&window=240
     *
     * @param from   source hospital ID
     * @param to     destination hospital ID
     * @param window ischemic window in minutes (default 240 = 4 h)
     */
    @GetMapping
    public ResponseEntity<TransitRoute> compute(
            @RequestParam Long from,
            @RequestParam Long to,
            @RequestParam(defaultValue = "240") long window) {

        TransitRoute route = routeService.computeRoute(from, to, window);
        return ResponseEntity.ok(route);
    }
}
