package com.deepdarkness.deepemule.controls

import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import androidx.fragment.app.Fragment

class BaseControlsFragment : Fragment() {

    private var consoleType: String = "SNES"

    override fun onCreateView(
        inflater: LayoutInflater,
        container: ViewGroup?,
        savedInstanceState: Bundle?
    ): View? {
        val typeStr = arguments?.getString("consoleType") ?: "SNES"
        val console = ControlsFactory.fromString(typeStr)
        val layoutId = ControlsFactory.getLayoutResource(console, resources.configuration.orientation)
        return inflater.inflate(layoutId, container, false)
    }

    companion object {
        fun newInstance(consoleType: String): BaseControlsFragment {
            return BaseControlsFragment().apply {
                arguments = Bundle().apply {
                    putString("consoleType", consoleType)
                }
            }
        }
    }
}
